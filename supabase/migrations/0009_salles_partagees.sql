-- Salles partagées dans un hub : une salle, un projet ou une réunion « Équipe » (visibilite = public) est visible
-- par les membres du hub ; une tâche confiée à un membre arrive chez lui, avec une notification et des relances.
-- À exécuter dans Supabase (SQL Editor) après 0008. Ne supprime aucune donnée.
-- Chacun garde ses réunions dans ses propres lignes : ici on ne fait que les lire, et cocher une tâche.

-- ---------- outils ----------
create or replace function public.hub_norm(t text) returns text
language sql immutable set search_path = public as $$
  select trim(regexp_replace(translate(lower(coalesce(t, '')), 'àâäáãéèêëíìîïóòôöõúùûüçñ-''’', 'aaaaaeeeeiiiiooooouuuucn   '), '\s+', ' ', 'g'))
$$;

-- Membre à part entière (les invités ne voient que ce qui leur est confié)
create or replace function public.hub_full_member(p_org uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where org_id = p_org and user_id = p_user and role in ('admin', 'membre'))
$$;

-- Quel membre du hub est « Paul Martin » ? Nom complet, sinon prénom seul s'il n'y a aucun doute.
create or replace function public.hub_who(p_org uuid, p_nom text, p_participants jsonb) returns uuid
language plpgsql stable security definer set search_path = public as $$
declare n text := hub_norm(p_nom); ids uuid[];
begin
  if n = '' then return null; end if;
  select array_agg(p.id) into ids from memberships m join profiles p on p.id = m.user_id
    where m.org_id = p_org and n in (hub_norm(concat_ws(' ', p.prenom, p.nom)), hub_norm(concat_ws(' ', p.nom, p.prenom)));
  if array_length(ids, 1) = 1 then return ids[1]; end if;
  if ids is not null or position(' ' in n) > 0 then return null; end if;
  select array_agg(p.id) into ids from memberships m join profiles p on p.id = m.user_id
    where m.org_id = p_org and hub_norm(p.prenom) = n;
  if coalesce(array_length(ids, 1), 0) <> 1 then return null; end if;
  -- un participant extérieur porte le même prénom : on ne devine pas
  if exists (select 1 from jsonb_array_elements(case when jsonb_typeof(p_participants) = 'array' then p_participants else '[]'::jsonb end) x, profiles p
    where p.id = ids[1] and hub_norm(x->>'prenom') = n and hub_norm(x->>'nom') not in ('', hub_norm(p.nom))) then return null; end if;
  return ids[1];
end $$;

-- ---------- à chaque enregistrement d'une réunion : repérer les tâches et leur responsable ----------
create or replace function public.hub_tasks_prepare() returns trigger
language plpgsql security definer set search_path = public as $$
declare t jsonb; o jsonb; old_todo jsonb := '[]'::jsonb; res jsonb := '[]'::jsonb; who uuid; used text[] := '{}'; tid text;
begin
  if new.coll <> 'meetings' or jsonb_typeof(new.data->'todo') is distinct from 'array' then return new; end if;
  if tg_op = 'UPDATE' then old_todo := old.data->'todo';
  else select d.data->'todo' into old_todo from hub_docs d where d.org_id = new.org_id and d.user_id = new.user_id and d.coll = new.coll and d.doc_id = new.doc_id; end if;
  if jsonb_typeof(old_todo) is distinct from 'array' then old_todo := '[]'::jsonb; end if;
  for t in select value from jsonb_array_elements(new.data->'todo') loop
    if jsonb_typeof(t) <> 'object' then res := res || jsonb_build_array(t); continue; end if;
    tid := t->>'tid'; o := null;
    if coalesce(tid, '') = '' or tid = any(used) then
      select value into o from jsonb_array_elements(old_todo) where value->>'tache' = t->>'tache' and not (value->>'tid' = any(used)) limit 1;
      tid := coalesce(o->>'tid', gen_random_uuid()::text);
    else
      select value into o from jsonb_array_elements(old_todo) where value->>'tid' = tid limit 1;
    end if;
    used := used || tid;
    -- la tâche a été cochée par son responsable et cet appareil ne le sait pas encore : on garde sa réponse
    if o ? 'srv' and (o->>'srv') is distinct from (t->>'srv') and coalesce(t->>'srv', '-') <> coalesce(nullif(current_setting('hub.reponse', true), ''), '+') then
      t := t || jsonb_build_object('done', o->'done', 'doneAt', o->'doneAt', 'doneBy', o->'doneBy', 'srv', o->'srv');
    end if;
    -- réunion tenue avec un jumeau IA : personne ne reçoit de tâche tant que la vraie personne n'a pas validé
    who := case when new.data ? 'jumeau' and coalesce(new.data->'jumeau'->>'etat', '') <> 'valide' then null else hub_who(new.org_id, t->>'responsable', new.data->'participants') end;
    res := res || jsonb_build_array((t - 'respId') || jsonb_build_object('tid', tid) || case when who is null then '{}'::jsonb else jsonb_build_object('respId', who) end);
  end loop;
  new.data := jsonb_set(new.data, '{todo}', res);
  return new;
end $$;
drop trigger if exists hub_tasks_prepare on public.hub_docs;
create trigger hub_tasks_prepare before insert or update on public.hub_docs for each row execute function public.hub_tasks_prepare();

-- Tâches déjà enregistrées : on leur donne un identifiant et un responsable, sans envoyer de notification
update public.hub_docs set data = data where coll = 'meetings';

-- ---------- notifications ----------
create table if not exists public.hub_notifs (
  id bigint generated always as identity primary key,
  org_id uuid not null references public.organizations on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('tache', 'relance', 'fait')),
  cle text not null,
  owner_id uuid not null references auth.users on delete cascade,
  meeting_id text not null,
  tid text not null,
  texte text not null,
  reunion text not null default '',
  de text not null default '',
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (org_id, user_id, cle)
);
create index if not exists hub_notifs_user on public.hub_notifs (user_id, org_id, created_at desc);
alter table public.hub_notifs enable row level security;
revoke all on public.hub_notifs from anon, authenticated;   -- lisible seulement par les fonctions ci-dessous

create or replace function public.hub_nom(p_user uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(trim(concat_ws(' ', prenom, nom)), ''), 'Un membre du hub') from profiles where id = p_user
$$;

create or replace function public.hub_tasks_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare todo jsonb;
begin
  if tg_op = 'DELETE' then
    if old.coll = 'meetings' then delete from hub_notifs where org_id = old.org_id and owner_id = old.user_id and meeting_id = old.doc_id; end if;
    return old;
  end if;
  if new.coll <> 'meetings' then return new; end if;
  todo := case when jsonb_typeof(new.data->'todo') = 'array' then new.data->'todo' else '[]'::jsonb end;
  -- tâche supprimée ou confiée à quelqu'un d'autre : l'ancienne notification disparaît
  delete from hub_notifs n where n.org_id = new.org_id and n.owner_id = new.user_id and n.meeting_id = new.doc_id and n.kind in ('tache', 'relance')
    and not exists (select 1 from jsonb_array_elements(todo) t where t->>'tid' = n.tid and t->>'respId' = n.user_id::text);
  insert into hub_notifs (org_id, user_id, kind, cle, owner_id, meeting_id, tid, texte, reunion, de)
  select new.org_id, (t->>'respId')::uuid, 'tache', 'tache:' || (t->>'tid'), new.user_id, new.doc_id, t->>'tid',
         left(coalesce(t->>'tache', ''), 300), left(coalesce(new.data->>'titre', ''), 200), hub_nom(new.user_id)
  from jsonb_array_elements(todo) t
  where not (new.data ? 'shared') and t ? 'respId' and t->>'respId' <> new.user_id::text and coalesce(t->>'done', 'false') <> 'true'
  on conflict (org_id, user_id, cle) do nothing;
  return new;
end $$;
drop trigger if exists hub_tasks_notify on public.hub_docs;
create trigger hub_tasks_notify after insert or update or delete on public.hub_docs for each row execute function public.hub_tasks_notify();

-- ---------- qui voit quoi ----------
-- Une salle est visible si elle est « Équipe » ; un projet, si lui et sa salle le sont.
create or replace function public.hub_project_shared(p_org uuid, p_owner uuid, p_id text) returns boolean
language sql stable security definer set search_path = public as $$
  with p as (
    select d.user_id, d.data from hub_docs d where d.org_id = p_org and d.coll = 'projects' and d.doc_id = p_id
      and hub_full_member(p_org, d.user_id)
      -- la ligne du propriétaire de la réunion d'abord : personne ne peut rendre visible la salle d'un autre
      and (d.user_id = p_owner or not exists (select 1 from hub_docs x where x.org_id = p_org and x.coll = 'projects' and x.doc_id = p_id and x.user_id = p_owner))
  )
  select exists (select 1 from p where p.data->>'visibilite' = 'public' and not (p.data ? 'shared') and (
    coalesce(p.data->>'parentId', '') = '' or exists (
      select 1 from hub_docs e where e.org_id = p_org and e.coll = 'projects' and e.doc_id = p.data->>'parentId' and e.data->>'visibilite' = 'public' and hub_full_member(p_org, e.user_id)
        and (e.user_id = p.user_id or not exists (select 1 from hub_docs y where y.org_id = p_org and y.coll = 'projects' and y.doc_id = e.doc_id and y.user_id = p.user_id)))))
$$;

create or replace function public.hub_meeting_shared(p_org uuid, p_owner uuid, p_data jsonb) returns boolean
language sql stable security definer set search_path = public as $$
  select p_data->>'visibilite' = 'public' and not (p_data ? 'shared')
    -- un échange avec un jumeau IA ne se partage qu'une fois validé par la vraie personne
    and (not (p_data ? 'jumeau') or coalesce(p_data->'jumeau'->>'etat', '') = 'valide') and coalesce(p_data->>'projetId', '') <> ''
    and hub_full_member(p_org, p_owner) and hub_project_shared(p_org, p_owner, p_data->>'projetId')
$$;

-- Relances : tâche en retard (ou sans échéance depuis 7 jours), une relance tous les 3 jours, 5 au maximum
create or replace function public.hub_relances(p_org uuid, p_user uuid) returns void
language sql security definer set search_path = public as $$
  insert into hub_notifs (org_id, user_id, kind, cle, owner_id, meeting_id, tid, texte, reunion, de)
  select n.org_id, n.user_id, 'relance', 'relance:' || n.tid || ':' || x.base || ':' || (x.jours / 3), n.owner_id, n.meeting_id, n.tid, left(coalesce(t->>'tache', ''), 300), n.reunion, n.de
  from hub_notifs n
  join hub_docs d on d.org_id = n.org_id and d.user_id = n.owner_id and d.coll = 'meetings' and d.doc_id = n.meeting_id
  cross join lateral jsonb_array_elements(d.data->'todo') t
  cross join lateral (select case when t->>'due' ~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d)$' then (t->>'due')::date + 1
                                  when t->>'due' ~ '^\d{4}-(0[1-9]|1[0-2])-3[01]$' then (left(t->>'due', 8) || '28')::date + 4
                                  else (n.created_at at time zone 'Europe/Paris')::date + 7 end as base) b
  cross join lateral (select b.base, (now() at time zone 'Europe/Paris')::date - b.base as jours) x
  where n.org_id = p_org and n.user_id = p_user and n.kind = 'tache' and t->>'tid' = n.tid and t->>'respId' = p_user::text
    and coalesce(t->>'done', 'false') <> 'true' and x.jours between 0 and 14
  on conflict (org_id, user_id, cle) do nothing;
$$;

-- ---------- ce que l'application lit : contenu de l'équipe, tâches qu'on m'a confiées, notifications ----------
create or replace function public.hub_team(p_org uuid) returns json
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); plein boolean;
begin
  if u is null or not exists (select 1 from memberships where org_id = p_org and user_id = u) then raise exception 'hub'; end if;
  plein := hub_full_member(p_org, u);
  perform hub_relances(p_org, u);
  return json_build_object(
    'projects', case when plein then (select coalesce(json_agg(json_build_object('owner', d.user_id, 'from', hub_nom(d.user_id), 'data', d.data)), '[]'::json)
      from hub_docs d where d.org_id = p_org and d.coll = 'projects' and d.user_id <> u and hub_project_shared(p_org, d.user_id, d.doc_id)) else '[]'::json end,
    -- la transcription mot à mot reste chez son auteur
    'meetings', case when plein then (select coalesce(json_agg(json_build_object('owner', d.user_id, 'from', hub_nom(d.user_id), 'data', d.data - 'txt')), '[]'::json)
      from hub_docs d where d.org_id = p_org and d.coll = 'meetings' and d.user_id <> u and hub_meeting_shared(p_org, d.user_id, d.data)) else '[]'::json end,
    'tasks', (select coalesce(json_agg(json_build_object('owner', d.user_id, 'from', hub_nom(d.user_id), 'mid', d.doc_id, 'titre', d.data->>'titre', 'date', d.data->>'date', 'todo', t)), '[]'::json)
      from hub_docs d cross join lateral jsonb_array_elements(case when jsonb_typeof(d.data->'todo') = 'array' then d.data->'todo' else '[]'::jsonb end) t
      where d.org_id = p_org and d.coll = 'meetings' and d.user_id <> u and not (d.data ? 'shared') and t->>'respId' = u::text
        and not (plein and hub_meeting_shared(p_org, d.user_id, d.data))),
    'notifs', (select coalesce(json_agg(x), '[]'::json) from (select id, kind, owner_id as owner, meeting_id as mid, tid, texte, reunion, de, created_at as le, read_at is not null as lu
      from hub_notifs where org_id = p_org and user_id = u order by created_at desc, id desc limit 40) x));
end $$;

-- Cocher ou décocher une tâche : son responsable, ou un membre qui voit la réunion
create or replace function public.hub_task_done(p_org uuid, p_owner uuid, p_meeting text, p_tid text, p_done boolean) returns boolean
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); d jsonb; t jsonb; res jsonb; s text := gen_random_uuid()::text;
begin
  if u is null or not exists (select 1 from memberships where org_id = p_org and user_id = u) then raise exception 'hub'; end if;
  select data into d from hub_docs where org_id = p_org and user_id = p_owner and coll = 'meetings' and doc_id = p_meeting for update;
  if d is null or jsonb_typeof(d->'todo') is distinct from 'array' then return false; end if;
  select value into t from jsonb_array_elements(d->'todo') where value->>'tid' = p_tid limit 1;
  if t is null then return false; end if;
  if (t->>'respId') is distinct from u::text and not (hub_full_member(p_org, u) and hub_meeting_shared(p_org, p_owner, d)) then return false; end if;
  select jsonb_agg(case when value->>'tid' = p_tid then value || jsonb_build_object('done', p_done, 'doneAt', case when p_done then to_jsonb(now()) else 'null'::jsonb end, 'doneBy', hub_nom(u), 'srv', s) else value end order by ordinality)
    into res from jsonb_array_elements(d->'todo') with ordinality;
  -- cette écriture-ci est la nouvelle réponse : la règle de fusion ne doit pas la remplacer par l'ancienne
  perform set_config('hub.reponse', s, true);
  update hub_docs set data = jsonb_set(d, '{todo}', res), updated_at = now() where org_id = p_org and user_id = p_owner and coll = 'meetings' and doc_id = p_meeting;
  perform set_config('hub.reponse', '', true);
  update hub_notifs set read_at = coalesce(read_at, now()) where org_id = p_org and tid = p_tid and kind in ('tache', 'relance') and p_done;
  if p_owner <> u then
    delete from hub_notifs where org_id = p_org and user_id = p_owner and cle = 'fait:' || p_tid;
    if p_done then
      insert into hub_notifs (org_id, user_id, kind, cle, owner_id, meeting_id, tid, texte, reunion, de)
      values (p_org, p_owner, 'fait', 'fait:' || p_tid, p_owner, p_meeting, p_tid, left(coalesce(t->>'tache', ''), 300), left(coalesce(d->>'titre', ''), 200), hub_nom(u));
    end if;
  end if;
  return true;
end $$;

create or replace function public.hub_notifs_lues(p_org uuid) returns void
language sql security definer set search_path = public as $$
  update hub_notifs set read_at = now() where org_id = p_org and user_id = auth.uid() and read_at is null
$$;

revoke all on function public.hub_who(uuid, text, jsonb), public.hub_nom(uuid), public.hub_full_member(uuid, uuid), public.hub_relances(uuid, uuid),
  public.hub_project_shared(uuid, uuid, text), public.hub_meeting_shared(uuid, uuid, jsonb), public.hub_tasks_prepare(), public.hub_tasks_notify(),
  public.hub_team(uuid), public.hub_task_done(uuid, uuid, text, text, boolean), public.hub_notifs_lues(uuid) from public, anon, authenticated;
grant execute on function public.hub_team(uuid), public.hub_task_done(uuid, uuid, text, text, boolean), public.hub_notifs_lues(uuid) to authenticated;
