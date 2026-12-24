-- Partager un projet (avec ses sous-projets et réunions) ou une réunion, par lien, comme Google Drive.
-- Accès : privé (lien désactivé) ou « toute personne ayant le lien », en Lecteur ou Éditeur.
-- La personne qui reçoit le lien l'ajoute dans un de ses hubs ; le contenu reste celui du propriétaire
-- (relu à chaque ouverture) et un Éditeur peut modifier les réunions.

create table if not exists public.hub_shares (
  token text primary key,
  owner_id uuid not null references auth.users on delete cascade,
  org_id uuid not null references public.organizations on delete cascade,
  kind text not null check (kind in ('project', 'meeting')),
  ref_id text not null,
  role text not null default 'lecteur' check (role in ('lecteur', 'editeur')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, org_id, kind, ref_id)
);
alter table public.hub_shares enable row level security;
drop policy if exists "mes partages" on public.hub_shares;
create policy "mes partages" on public.hub_shares for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid() and exists (select 1 from memberships m where m.user_id = auth.uid() and m.org_id = hub_shares.org_id));

-- Contenu partagé, lu chez le propriétaire (personne connectée requise)
create or replace function public.share_snapshot(p_token text)
returns json language plpgsql stable security definer set search_path = public as $$
declare s hub_shares; ids text[]; proj jsonb; owner text; hub text;
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  select * into s from hub_shares where token = p_token;
  if s.token is null or not s.active then return null; end if;
  select trim(coalesce(prenom, '') || ' ' || coalesce(nom, '')) into owner from profiles where id = s.owner_id;
  select nom into hub from organizations where id = s.org_id;
  if s.kind = 'project' then
    select data into proj from hub_docs where org_id = s.org_id and user_id = s.owner_id and coll = 'projects' and doc_id = s.ref_id;
    if proj is null then return null; end if;
    select array_agg(doc_id) into ids from hub_docs where org_id = s.org_id and user_id = s.owner_id and coll = 'projects'
      and (doc_id = s.ref_id or data->>'parentId' = s.ref_id);
    return json_build_object('kind', s.kind, 'role', s.role, 'owner', owner, 'hub', hub, 'self', s.owner_id = auth.uid(),
      'projects', (select coalesce(json_agg(data), '[]'::json) from hub_docs where org_id = s.org_id and user_id = s.owner_id and coll = 'projects' and doc_id = any(ids)),
      'meetings', (select coalesce(json_agg(data), '[]'::json) from hub_docs where org_id = s.org_id and user_id = s.owner_id and coll = 'meetings' and data->>'projetId' = any(ids)));
  else
    return json_build_object('kind', s.kind, 'role', s.role, 'owner', owner, 'hub', hub, 'self', s.owner_id = auth.uid(), 'projects', '[]'::json,
      'meetings', (select coalesce(json_agg(data), '[]'::json) from hub_docs where org_id = s.org_id and user_id = s.owner_id and coll = 'meetings' and doc_id = s.ref_id));
  end if;
end $$;

-- Un Éditeur modifie (ou ajoute) une réunion dans le contenu partagé
create or replace function public.share_put_meeting(p_token text, p_data jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare s hub_shares; ok boolean; mid text := p_data->>'id';
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  select * into s from hub_shares where token = p_token;
  if s.token is null or not s.active or s.role <> 'editeur' then return false; end if;
  if mid is null or length(p_data::text) > 900000 then return false; end if;
  if s.kind = 'meeting' then ok := mid = s.ref_id;
  else ok := exists (select 1 from hub_docs where org_id = s.org_id and user_id = s.owner_id and coll = 'projects'
      and doc_id = p_data->>'projetId' and (doc_id = s.ref_id or data->>'parentId' = s.ref_id));
  end if;
  if not ok then return false; end if;
  insert into hub_docs (org_id, user_id, coll, doc_id, data, updated_at)
  values (s.org_id, s.owner_id, 'meetings', mid, p_data - 'shared', now())
  on conflict (org_id, user_id, coll, doc_id) do update set data = excluded.data, updated_at = now();
  return true;
end $$;

grant execute on function public.share_snapshot(text), public.share_put_meeting(text, jsonb) to authenticated;
