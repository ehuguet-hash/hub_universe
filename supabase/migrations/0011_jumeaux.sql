-- Jumeau IA : chacun entraîne le sien, décide s'il est ouvert et à qui. Une réunion tenue avec un jumeau
-- reste « à faire valider » tant que la vraie personne n'a pas répondu.
-- À exécuter dans Supabase (SQL Editor) après 0010. Ne supprime aucune donnée.
create table if not exists public.hub_jumeaux (
  org_id uuid not null references public.organizations on delete cascade,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  notes jsonb not null default '[]' check (jsonb_typeof(notes) = 'array' and char_length(notes::text) <= 200000),
  acces text not null default 'ferme' check (acces in ('ferme', 'choisis', 'equipe')),   -- fermé par défaut
  autorises uuid[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
alter table public.hub_jumeaux enable row level security;
drop policy if exists "jumeau : le mien" on public.hub_jumeaux;
create policy "jumeau : le mien" on public.hub_jumeaux for all to authenticated
  using (user_id = auth.uid() and public.is_member(org_id)) with check (user_id = auth.uid() and public.is_member(org_id));
revoke all on public.hub_jumeaux from anon;
grant select, insert, update, delete on public.hub_jumeaux to authenticated;

-- Les notes partageables : une note marquée privée ne sort jamais (elle ne sert qu'au CV et à la description)
create or replace function public.hub_notes_partagees(p_notes jsonb) returns jsonb
language sql immutable set search_path = public as $$
  select coalesce(jsonb_agg(x), '[]'::jsonb) from jsonb_array_elements(p_notes) x where coalesce(x->>'prive', 'false') <> 'true'
$$;

create or replace function public.hub_jumeau_ouvert(p_org uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from hub_jumeaux j where j.org_id = p_org and j.user_id = p_user and j.user_id <> auth.uid() and jsonb_array_length(hub_notes_partagees(j.notes)) > 0
    and hub_full_member(p_org, auth.uid()) and hub_full_member(p_org, p_user) and (j.acces = 'equipe' or (j.acces = 'choisis' and auth.uid() = any(j.autorises))))
$$;

-- Les jumeaux auxquels j'ai accès
create or replace function public.hub_jumeaux_liste(p_org uuid) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', j.user_id, 'nom', hub_nom(j.user_id), 'maj', j.updated_at)), '[]'::json) from hub_jumeaux j where j.org_id = p_org and hub_jumeau_ouvert(p_org, j.user_id)
$$;

-- Ce que le jumeau sait (lu par le serveur au nom d'une personne autorisée)
create or replace function public.hub_jumeau_notes(p_org uuid, p_user uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('nom', hub_nom(j.user_id), 'poste', (select poste from memberships where org_id = p_org and user_id = p_user), 'notes', hub_notes_partagees(j.notes))
  from hub_jumeaux j where j.org_id = p_org and j.user_id = p_user and hub_jumeau_ouvert(p_org, p_user)
$$;

-- ---------- réunions à faire valider ----------
create table if not exists public.hub_validations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations on delete cascade,
  demandeur uuid not null references auth.users on delete cascade,
  personne uuid not null references auth.users on delete cascade,
  meeting_id text not null,
  contenu jsonb not null check (char_length(contenu::text) <= 200000),
  etat text not null default 'attente' check (etat in ('attente', 'valide', 'corrige', 'refuse')),
  commentaire text not null default '',
  created_at timestamptz not null default now(),
  repondu_at timestamptz,
  unique (org_id, demandeur, meeting_id)
);
alter table public.hub_validations enable row level security;
revoke all on public.hub_validations from anon, authenticated;

alter table public.hub_notifs drop constraint if exists hub_notifs_kind_check;
alter table public.hub_notifs add constraint hub_notifs_kind_check check (kind in ('tache', 'relance', 'fait', 'validation', 'reponse', 'acces', 'acces_ok'));

create or replace function public.hub_validation_demander(p_org uuid, p_personne uuid, p_meeting text, p_echange jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare i uuid; d jsonb;
begin
  if not hub_jumeau_ouvert(p_org, p_personne) then raise exception 'jumeau fermé'; end if;
  select data into d from hub_docs where org_id = p_org and user_id = auth.uid() and coll = 'meetings' and doc_id = p_meeting;
  if d is null or d->'jumeau'->>'id' is distinct from p_personne::text then raise exception 'réunion'; end if;
  insert into hub_validations (org_id, demandeur, personne, meeting_id, contenu) values (p_org, auth.uid(), p_personne, p_meeting,
    jsonb_build_object('titre', d->'titre', 'synthese', d->'synthese', 'decisions', d->'decisions', 'taches', (select coalesce(jsonb_agg(jsonb_build_object('tache', t->>'tache', 'responsable', t->>'responsable', 'echeance', t->>'echeance')), '[]'::jsonb)
      from jsonb_array_elements(case when jsonb_typeof(d->'todo') = 'array' then d->'todo' else '[]'::jsonb end) t), 'echange', p_echange))
    on conflict (org_id, demandeur, meeting_id) do nothing returning id into i;
  if i is null then return null; end if;
  insert into hub_notifs (org_id, user_id, kind, cle, owner_id, meeting_id, tid, texte, reunion, de)
    values (p_org, p_personne, 'validation', 'validation:' || i, auth.uid(), p_meeting, i::text, left(coalesce(d->>'titre', 'Réunion'), 300), 'Réunion avec votre jumeau', hub_nom(auth.uid()));
  return i;
end $$;

create or replace function public.hub_validation_lire(p_id uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('id', id, 'recue', personne = auth.uid(), 'de', hub_nom(demandeur), 'a', hub_nom(personne), 'contenu', contenu, 'etat', etat, 'commentaire', commentaire, 'le', created_at) from hub_validations where id = p_id and auth.uid() in (personne, demandeur) and is_member(org_id)
$$;

create or replace function public.hub_validation_repondre(p_id uuid, p_etat text, p_commentaire text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v hub_validations;
begin
  if p_etat not in ('valide', 'corrige', 'refuse') then return false; end if;
  update hub_validations set etat = p_etat, commentaire = left(coalesce(p_commentaire, ''), 2000), repondu_at = now()
    where id = p_id and personne = auth.uid() and etat = 'attente' and is_member(org_id) returning * into v;
  if v.id is null then return false; end if;
  -- la réunion du demandeur porte la réponse ; si c'est validé, les tâches partent chez leurs responsables
  update hub_docs set data = jsonb_set(data, '{jumeau}', (data->'jumeau') || jsonb_build_object('etat', v.etat, 'commentaire', v.commentaire, 'le', now())), updated_at = now()
    where org_id = v.org_id and user_id = v.demandeur and coll = 'meetings' and doc_id = v.meeting_id and data ? 'jumeau';
  insert into hub_notifs (org_id, user_id, kind, cle, owner_id, meeting_id, tid, texte, reunion, de)
    values (v.org_id, v.demandeur, 'reponse', 'reponse:' || v.id, v.demandeur, v.meeting_id, v.id::text, left(coalesce(v.contenu->>'titre', 'Réunion'), 300),
      case when v.contenu->>'type' = 'avis' then 'Avis reçu' when v.etat = 'valide' then 'Validée' when v.etat = 'corrige' then 'À corriger' else 'Refusée' end, hub_nom(v.personne)) on conflict do nothing;
  update hub_notifs set read_at = coalesce(read_at, now()) where org_id = v.org_id and user_id = v.personne and cle = 'validation:' || v.id;
  return true;
end $$;

-- ---------- demandes d'avis à la vraie personne (avec, s'il y en a une, la réponse de son jumeau) ----------
create or replace function public.hub_avis_demander(p_org uuid, p_personnes uuid[], p_questions jsonb, p_jumeau text, p_reunion text, p_contexte text) returns json
language plpgsql security definer set search_path = public as $$
declare i uuid; g uuid := gen_random_uuid(); u uuid := auth.uid(); p uuid; qs jsonb; res jsonb := '[]'::jsonb; n int := (select count(distinct x) from unnest(p_personnes) x);
begin
  if not hub_full_member(p_org, u) or coalesce(n, 0) not between 1 and 30 then raise exception 'personne'; end if;
  if jsonb_typeof(p_questions) is distinct from 'array' then raise exception 'question'; end if;
  select jsonb_agg(jsonb_build_object('q', left(trim(x->>'q'), 1000), 'choix', case when jsonb_typeof(x->'choix') = 'array' then (select coalesce(jsonb_agg(left(trim(c), 80)), '[]'::jsonb) from jsonb_array_elements_text(x->'choix') with ordinality o(c, k) where trim(c) <> '' and k <= 8) else '[]'::jsonb end))
    into qs from jsonb_array_elements(p_questions) x where char_length(trim(coalesce(x->>'q', ''))) >= 3;
  if coalesce(jsonb_array_length(qs), 0) not between 1 and 5 then raise exception 'question'; end if;
  if (select count(*) from hub_validations where org_id = p_org and demandeur = u and etat = 'attente') + n > 200 then raise exception 'trop de demandes en attente'; end if;
  for p in select distinct x from unnest(p_personnes) x loop
    if p = u or not hub_full_member(p_org, p) then raise exception 'personne'; end if;
    i := gen_random_uuid();
    insert into hub_validations (id, org_id, demandeur, personne, meeting_id, contenu) values (i, p_org, u, p, 'avis:' || i,
      jsonb_build_object('type', 'avis', 'groupe', g, 'titre', left(qs->0->>'q', 300), 'questions', qs, 'jumeau', case when n = 1 then left(coalesce(p_jumeau, ''), 3000) else '' end, 'reunion', left(coalesce(p_reunion, ''), 200), 'contexte', left(coalesce(p_contexte, ''), 2000)));
    insert into hub_notifs (org_id, user_id, kind, cle, owner_id, meeting_id, tid, texte, reunion, de)
      values (p_org, p, 'validation', 'validation:' || i, u, 'avis:' || i, i::text, left(qs->0->>'q', 300), 'Demande d''avis', hub_nom(u));
    res := res || jsonb_build_array(jsonb_build_object('id', i, 'personne', p));
  end loop;
  return json_build_object('groupe', g, 'demandes', res);
end $$;

-- Desk : demandes reçues et envoyées
create or replace function public.hub_demandes(p_org uuid) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(x order by x.attente desc, x.le desc), '[]'::json) from (
    select v.id, v.personne = auth.uid() as recue, hub_nom(case when v.personne = auth.uid() then v.demandeur else v.personne end) as qui, v.contenu->>'titre' as titre, coalesce(v.contenu->>'type', 'reunion') as type,
      v.contenu->>'reunion' as reunion, v.contenu->>'groupe' as groupe, v.etat, v.commentaire, v.etat = 'attente' as attente, v.created_at as le
    from hub_validations v where v.org_id = p_org and auth.uid() in (v.personne, v.demandeur) and is_member(p_org) order by (v.etat = 'attente') desc, v.created_at desc limit 40) x
$$;

-- ---------- demander l'accès à un jumeau fermé ----------
create or replace function public.hub_jumeaux_fermes(p_org uuid) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', j.user_id, 'nom', hub_nom(j.user_id), 'demande', exists (select 1 from hub_notifs n where n.org_id = p_org and n.user_id = j.user_id and n.cle = 'acces:' || auth.uid() and n.created_at > now() - interval '7 days'))), '[]'::json)
  from hub_jumeaux j where j.org_id = p_org and j.user_id <> auth.uid() and jsonb_array_length(hub_notes_partagees(j.notes)) > 0 and hub_full_member(p_org, auth.uid()) and hub_full_member(p_org, j.user_id) and not hub_jumeau_ouvert(p_org, j.user_id)
$$;
create or replace function public.hub_acces_demander(p_org uuid, p_personne uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if hub_jumeau_ouvert(p_org, p_personne) or not hub_full_member(p_org, auth.uid()) or not exists (select 1 from hub_jumeaux where org_id = p_org and user_id = p_personne and jsonb_array_length(hub_notes_partagees(notes)) > 0) then return false; end if;
  delete from hub_notifs where org_id = p_org and user_id = p_personne and cle = 'acces:' || auth.uid() and created_at <= now() - interval '7 days';
  insert into hub_notifs (org_id, user_id, kind, cle, owner_id, meeting_id, tid, texte, reunion, de)
    values (p_org, p_personne, 'acces', 'acces:' || auth.uid(), auth.uid(), '', auth.uid()::text, hub_nom(auth.uid()) || ' voudrait parler à votre jumeau', '', hub_nom(auth.uid())) on conflict do nothing;
  return true;
end $$;
create or replace function public.hub_acces_accorder(p_org uuid, p_demandeur uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  -- uniquement si cette personne a vraiment demandé
  if not hub_full_member(p_org, p_demandeur) or not exists (select 1 from hub_notifs where org_id = p_org and user_id = auth.uid() and cle = 'acces:' || p_demandeur) then return false; end if;
  update hub_jumeaux set autorises = case when acces = 'ferme' then array[p_demandeur] when p_demandeur = any(autorises) then autorises else autorises || p_demandeur end,
    acces = case when acces = 'equipe' then 'equipe' else 'choisis' end where org_id = p_org and user_id = auth.uid();
  if not found then return false; end if;
  delete from hub_notifs where org_id = p_org and user_id = p_demandeur and cle = 'acces_ok:' || auth.uid();
  insert into hub_notifs (org_id, user_id, kind, cle, owner_id, meeting_id, tid, texte, reunion, de)
    values (p_org, p_demandeur, 'acces_ok', 'acces_ok:' || auth.uid(), auth.uid(), '', auth.uid()::text, 'Vous pouvez parler au jumeau de ' || hub_nom(auth.uid()), '', hub_nom(auth.uid()));
  return true;
end $$;
revoke all on function public.hub_avis_demander(uuid, uuid[], jsonb, text, text, text), public.hub_demandes(uuid), public.hub_jumeaux_fermes(uuid), public.hub_acces_demander(uuid, uuid), public.hub_acces_accorder(uuid, uuid) from public, anon, authenticated;
grant execute on function public.hub_avis_demander(uuid, uuid[], jsonb, text, text, text), public.hub_demandes(uuid), public.hub_jumeaux_fermes(uuid), public.hub_acces_demander(uuid, uuid), public.hub_acces_accorder(uuid, uuid) to authenticated;

-- ---------- limite d'usage de l'IA : par personne et par jour ----------
create table if not exists public.ia_usage (user_id uuid not null references auth.users on delete cascade, jour date not null, n int not null default 0, primary key (user_id, jour));
alter table public.ia_usage enable row level security;
revoke all on public.ia_usage from anon, authenticated;
create or replace function public.ia_compter() returns boolean
language plpgsql security definer set search_path = public as $$
declare c int;
begin
  if auth.uid() is null then return false; end if;
  insert into ia_usage (user_id, jour, n) values (auth.uid(), (now() at time zone 'Europe/Paris')::date, 1) on conflict (user_id, jour) do update set n = ia_usage.n + 1 returning n into c;
  return c <= 300;
end $$;

revoke all on function public.hub_jumeau_ouvert(uuid, uuid), public.hub_jumeaux_liste(uuid), public.hub_jumeau_notes(uuid, uuid), public.hub_validation_demander(uuid, uuid, text, jsonb),
  public.hub_validation_lire(uuid), public.hub_validation_repondre(uuid, text, text), public.ia_compter() from public, anon, authenticated;
grant execute on function public.hub_jumeaux_liste(uuid), public.hub_jumeau_notes(uuid, uuid), public.hub_validation_demander(uuid, uuid, text, jsonb),
  public.hub_validation_lire(uuid), public.hub_validation_repondre(uuid, text, text), public.ia_compter() to authenticated;
