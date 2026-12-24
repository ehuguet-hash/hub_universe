-- Connecteur IA : une connexion par hub (et par personne).
-- Chaque accès donné à une IA est lié à un seul hub : l'IA ne voit que ce hub.
-- Les accès déjà donnés (sans hub) continuent de fonctionner sur tous les hubs de la personne.

alter table public.mcp_tokens add column if not exists org_id uuid references public.organizations on delete cascade;

create or replace function public.mcp_issue_code(p_challenge text, p_redirect text, p_client text, p_org uuid)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare c text;
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  if coalesce(length(p_challenge), 0) < 43 then raise exception 'pkce requis'; end if;
  if p_org is null or not exists (select 1 from memberships where user_id = auth.uid() and org_id = p_org) then raise exception 'hub'; end if;
  delete from mcp_tokens where expires_at < now();
  c := encode(extensions.gen_random_bytes(32), 'hex');
  insert into mcp_tokens (token_hash, kind, user_id, client_id, code_challenge, redirect_uri, expires_at, org_id)
  values (mcp_hash(c), 'code', auth.uid(), left(p_client, 200), p_challenge, p_redirect, now() + interval '5 minutes', p_org);
  return c;
end $$;

create or replace function public.mcp_new_pair2(p_user uuid, p_client text, p_org uuid)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare a text := encode(extensions.gen_random_bytes(32), 'hex'); r text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  insert into mcp_tokens (token_hash, kind, user_id, client_id, expires_at, org_id) values
    (mcp_hash(a), 'access', p_user, p_client, now() + interval '1 hour', p_org),
    (mcp_hash(r), 'refresh', p_user, p_client, now() + interval '60 days', p_org);
  return json_build_object('access_token', a, 'refresh_token', r, 'expires_in', 3600);
end $$;
revoke all on function public.mcp_new_pair2(uuid, text, uuid) from public, anon, authenticated;

create or replace function public.mcp_redeem_code(p_code text, p_verifier text, p_redirect text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare t mcp_tokens;
begin
  delete from mcp_tokens where token_hash = mcp_hash(p_code) and kind = 'code' returning * into t;
  if t is null or t.expires_at < now() then return null; end if;
  if t.redirect_uri is distinct from p_redirect then return null; end if;
  if translate(rtrim(encode(extensions.digest(p_verifier, 'sha256'), 'base64'), '='), '+/', '-_') <> t.code_challenge then return null; end if;
  return mcp_new_pair2(t.user_id, t.client_id, t.org_id);
end $$;

create or replace function public.mcp_refresh(p_refresh text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare t mcp_tokens;
begin
  delete from mcp_tokens where token_hash = mcp_hash(p_refresh) and kind = 'refresh' returning * into t;
  if t is null or t.expires_at < now() then return null; end if;
  return mcp_new_pair2(t.user_id, t.client_id, t.org_id);
end $$;

create or replace function public.mcp_tok(p_token text)
returns mcp_tokens language sql stable security definer set search_path = public, extensions as $$
  select * from mcp_tokens where token_hash = mcp_hash(p_token) and kind = 'access' and expires_at > now()
$$;
revoke all on function public.mcp_tok(text) from public, anon, authenticated;

create or replace function public.mcp_hubs(p_token text)
returns json language plpgsql stable security definer set search_path = public, extensions as $$
declare t mcp_tokens := mcp_tok(p_token);
begin
  if t.user_id is null then raise exception 'jeton invalide' using errcode = '28000'; end if;
  return coalesce((select json_agg(json_build_object('id', o.id, 'nom', o.nom) order by m.created_at)
    from memberships m join organizations o on o.id = m.org_id
    where m.user_id = t.user_id and (t.org_id is null or m.org_id = t.org_id)), '[]'::json);
end $$;

create or replace function public.mcp_docs(p_token text, p_coll text)
returns json language plpgsql stable security definer set search_path = public, extensions as $$
declare t mcp_tokens := mcp_tok(p_token);
begin
  if t.user_id is null then raise exception 'jeton invalide' using errcode = '28000'; end if;
  if p_coll not in ('projects', 'meetings', 'contacts', 'calls') then raise exception 'collection'; end if;
  return coalesce((select json_agg(json_build_object('org_id', d.org_id, 'id', d.doc_id, 'data', d.data))
    from hub_docs d where d.user_id = t.user_id and d.coll = p_coll and (t.org_id is null or d.org_id = t.org_id)
      and exists (select 1 from memberships m where m.user_id = t.user_id and m.org_id = d.org_id)), '[]'::json);
end $$;

create or replace function public.mcp_put_meeting(p_token text, p_org uuid, p_id text, p_data jsonb)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare t mcp_tokens := mcp_tok(p_token);
begin
  if t.user_id is null then raise exception 'jeton invalide' using errcode = '28000'; end if;
  if t.org_id is not null and t.org_id <> p_org then raise exception 'hub'; end if;
  if not exists (select 1 from memberships m where m.user_id = t.user_id and m.org_id = p_org) then raise exception 'hub'; end if;
  if length(p_data::text) > 900000 then raise exception 'trop volumineux'; end if;
  update hub_docs set data = p_data, updated_at = now()
    where org_id = p_org and user_id = t.user_id and coll = 'meetings' and doc_id = p_id;
  return found;
end $$;

-- Quelles IA sont connectées à ce hub pour moi ?
create or replace function public.mcp_status(p_org uuid)
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(distinct client_id), '[]'::json) from mcp_tokens
  where user_id = auth.uid() and kind = 'refresh' and expires_at > now() and (org_id = p_org or org_id is null)
$$;

-- Retirer l'accès des IA à un hub (ou à tous si p_org est vide)
create or replace function public.mcp_revoke(p_org uuid)
returns void language sql security definer set search_path = public as $$
  delete from mcp_tokens where user_id = auth.uid() and (p_org is null or org_id = p_org or org_id is null)
$$;

grant execute on function public.mcp_issue_code(text, text, text, uuid), public.mcp_status(uuid), public.mcp_revoke(uuid) to authenticated;
