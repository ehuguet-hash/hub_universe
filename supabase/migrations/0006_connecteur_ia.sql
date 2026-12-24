-- Connecteur IA (MCP) : Claude, ChatGPT… accèdent aux réunions, tâches, salles et contacts
-- de l'utilisateur, après son accord explicite (OAuth avec PKCE).
-- Les jetons sont aléatoires, stockés uniquement sous forme d'empreinte (sha256), révocables,
-- et ne donnent accès qu'aux données de la personne dans les hubs dont elle est membre.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.mcp_tokens (
  token_hash text primary key,
  kind text not null check (kind in ('code', 'access', 'refresh')),
  user_id uuid not null references auth.users on delete cascade,
  client_id text,
  code_challenge text,
  redirect_uri text,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists mcp_tokens_user on public.mcp_tokens (user_id);
alter table public.mcp_tokens enable row level security;
-- aucune règle : la table n'est lisible qu'à travers les fonctions ci-dessous
revoke all on public.mcp_tokens from anon, authenticated;

create or replace function public.mcp_hash(t text) returns text
language sql immutable set search_path = public, extensions as $$
  select encode(extensions.digest(t, 'sha256'), 'hex')
$$;

-- 1) la personne connectée autorise l'IA : un code à usage unique (5 minutes)
create or replace function public.mcp_issue_code(p_challenge text, p_redirect text, p_client text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare c text;
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  if coalesce(length(p_challenge), 0) < 43 then raise exception 'pkce requis'; end if;
  delete from mcp_tokens where expires_at < now();
  c := encode(extensions.gen_random_bytes(32), 'hex');
  insert into mcp_tokens (token_hash, kind, user_id, client_id, code_challenge, redirect_uri, expires_at)
  values (mcp_hash(c), 'code', auth.uid(), left(p_client, 200), p_challenge, p_redirect, now() + interval '5 minutes');
  return c;
end $$;

create or replace function public.mcp_new_pair(p_user uuid, p_client text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare a text := encode(extensions.gen_random_bytes(32), 'hex'); r text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  insert into mcp_tokens (token_hash, kind, user_id, client_id, expires_at) values
    (mcp_hash(a), 'access', p_user, p_client, now() + interval '1 hour'),
    (mcp_hash(r), 'refresh', p_user, p_client, now() + interval '60 days');
  return json_build_object('access_token', a, 'refresh_token', r, 'expires_in', 3600);
end $$;
revoke all on function public.mcp_new_pair(uuid, text) from public, anon, authenticated;

-- 2) l'IA échange le code contre des jetons (vérification PKCE S256)
create or replace function public.mcp_redeem_code(p_code text, p_verifier text, p_redirect text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare t mcp_tokens;
begin
  delete from mcp_tokens where token_hash = mcp_hash(p_code) and kind = 'code' returning * into t;
  if t is null or t.expires_at < now() then return null; end if;
  if t.redirect_uri is distinct from p_redirect then return null; end if;
  if translate(rtrim(encode(extensions.digest(p_verifier, 'sha256'), 'base64'), '='), '+/', '-_') <> t.code_challenge then return null; end if;
  return mcp_new_pair(t.user_id, t.client_id);
end $$;

-- 3) renouvellement (le jeton de renouvellement change à chaque fois)
create or replace function public.mcp_refresh(p_refresh text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare t mcp_tokens;
begin
  delete from mcp_tokens where token_hash = mcp_hash(p_refresh) and kind = 'refresh' returning * into t;
  if t is null or t.expires_at < now() then return null; end if;
  return mcp_new_pair(t.user_id, t.client_id);
end $$;

create or replace function public.mcp_user(p_token text)
returns uuid language sql stable security definer set search_path = public, extensions as $$
  select user_id from mcp_tokens where token_hash = mcp_hash(p_token) and kind = 'access' and expires_at > now()
$$;
revoke all on function public.mcp_user(text) from public, anon, authenticated;

-- 4) lecture : mes hubs
create or replace function public.mcp_hubs(p_token text)
returns json language plpgsql stable security definer set search_path = public, extensions as $$
declare u uuid := mcp_user(p_token);
begin
  if u is null then raise exception 'jeton invalide' using errcode = '28000'; end if;
  return coalesce((select json_agg(json_build_object('id', o.id, 'nom', o.nom) order by m.created_at)
    from memberships m join organizations o on o.id = m.org_id where m.user_id = u), '[]'::json);
end $$;

-- 5) lecture : mes documents (salles et projets, réunions, contacts, appels) dans mes hubs
create or replace function public.mcp_docs(p_token text, p_coll text)
returns json language plpgsql stable security definer set search_path = public, extensions as $$
declare u uuid := mcp_user(p_token);
begin
  if u is null then raise exception 'jeton invalide' using errcode = '28000'; end if;
  if p_coll not in ('projects', 'meetings', 'contacts', 'calls') then raise exception 'collection'; end if;
  return coalesce((select json_agg(json_build_object('org_id', d.org_id, 'id', d.doc_id, 'data', d.data))
    from hub_docs d where d.user_id = u and d.coll = p_coll
      and exists (select 1 from memberships m where m.user_id = u and m.org_id = d.org_id)), '[]'::json);
end $$;

-- 6) écriture : mettre à jour une réunion (ex. ajouter une tâche)
create or replace function public.mcp_put_meeting(p_token text, p_org uuid, p_id text, p_data jsonb)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare u uuid := mcp_user(p_token);
begin
  if u is null then raise exception 'jeton invalide' using errcode = '28000'; end if;
  if not exists (select 1 from memberships m where m.user_id = u and m.org_id = p_org) then raise exception 'hub'; end if;
  if length(p_data::text) > 900000 then raise exception 'trop volumineux'; end if;
  update hub_docs set data = p_data, updated_at = now()
    where org_id = p_org and user_id = u and coll = 'meetings' and doc_id = p_id;
  return found;
end $$;

-- 7) déconnecter toutes les IA de mon compte
create or replace function public.mcp_revoke_all()
returns void language sql security definer set search_path = public as $$
  delete from mcp_tokens where user_id = auth.uid()
$$;

grant execute on function public.mcp_issue_code(text, text, text), public.mcp_revoke_all() to authenticated;
grant execute on function public.mcp_redeem_code(text, text, text), public.mcp_refresh(text),
  public.mcp_hubs(text), public.mcp_docs(text, text), public.mcp_put_meeting(text, uuid, text, jsonb) to anon, authenticated;
