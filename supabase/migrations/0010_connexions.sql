-- Connexions : chaque personne branche SES outils sur SON hub (Make, Zapier, n8n, et par eux Asana, Trello, Google Sheets…).
-- La base envoie elle-même l'événement à l'adresse de la personne (extension pg_net de Supabase) : personne d'autre ne voit cette adresse.
-- À exécuter dans Supabase (SQL Editor) après 0009. Ne supprime aucune donnée.
create extension if not exists pg_net;

create table if not exists public.hub_connexions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  outil text not null check (outil in ('make', 'zapier', 'n8n')),
  cible text not null default '' check (char_length(cible) <= 60),
  url text not null,
  evenements text[] not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  dernier_envoi timestamptz,
  derniere_requete bigint
);
create index if not exists hub_connexions_user on public.hub_connexions (org_id, user_id) where active;
alter table public.hub_connexions enable row level security;
revoke all on public.hub_connexions from anon, authenticated;   -- uniquement par les fonctions ci-dessous

create table if not exists public.hub_envois (
  connexion_id uuid not null references public.hub_connexions on delete cascade,
  cle text not null,
  created_at timestamptz not null default now(),
  primary key (connexion_id, cle)
);
alter table public.hub_envois enable row level security;
revoke all on public.hub_envois from anon, authenticated;

-- Seules les adresses de ces services sont acceptées (jamais une adresse quelconque ou interne)
create or replace function public.hub_url_ok(p_outil text, p_url text) returns boolean
language sql immutable set search_path = public as $$
  select char_length(p_url) <= 500 and case p_outil
    when 'make' then p_url ~ '^https://hook\.([a-z0-9-]+\.)?(make|integromat)\.com/[A-Za-z0-9_-]+$'
    when 'zapier' then p_url ~ '^https://hooks\.zapier\.com/hooks/catch/[A-Za-z0-9/_-]+$'
    when 'n8n' then p_url ~ '^https://[a-z0-9-]+\.app\.n8n\.cloud/webhook/[A-Za-z0-9/_-]+$'
    else false end
$$;

create or replace function public.hub_envoyer(p_id uuid, p_cle text, p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare c hub_connexions; r bigint;
begin
  select * into c from hub_connexions where id = p_id and active;
  if c.id is null then return; end if;
  if p_cle is not null then
    insert into hub_envois (connexion_id, cle) values (p_id, p_cle) on conflict do nothing;
    if not found then return; end if;
  end if;
  r := net.http_post(url := c.url, body := p_data, timeout_milliseconds := 5000);
  update hub_connexions set dernier_envoi = now(), derniere_requete = r where id = p_id;
end $$;

create or replace function public.hub_salle(p_org uuid, p_user uuid, p_projet text, out salle text, out projet text)
language plpgsql stable security definer set search_path = public as $$
declare p jsonb; e jsonb;
begin
  select data into p from hub_docs where org_id = p_org and coll = 'projects' and doc_id = p_projet order by (user_id = p_user) desc limit 1;
  if p is null then salle := ''; projet := ''; return; end if;
  if coalesce(p->>'parentId', '') = '' then salle := p->>'nom'; projet := ''; return; end if;
  select data into e from hub_docs where org_id = p_org and coll = 'projects' and doc_id = p->>'parentId' order by (user_id = p_user) desc limit 1;
  salle := coalesce(e->>'nom', ''); projet := p->>'nom';
end $$;

create or replace function public.hub_connexions_declencher() returns trigger
language plpgsql security definer set search_path = public as $$
declare t jsonb; o jsonb; c hub_connexions; s record; hub text; base jsonb; qui uuid; prive boolean; todo jsonb; vieux jsonb := '[]'::jsonb;
begin
  if new.coll <> 'meetings' or new.data ? 'shared' then return new; end if;
  if not exists (select 1 from hub_connexions where org_id = new.org_id and active) then return new; end if;
  select nom into hub from organizations where id = new.org_id;
  s := hub_salle(new.org_id, new.user_id, new.data->>'projetId');
  todo := case when jsonb_typeof(new.data->'todo') = 'array' then new.data->'todo' else '[]'::jsonb end;
  if tg_op = 'UPDATE' and jsonb_typeof(old.data->'todo') = 'array' then vieux := old.data->'todo'; end if;

  -- 1) une synthèse de réunion est prête
  if new.data->>'status' = 'synthese' and (tg_op = 'INSERT' or old.data->>'status' is distinct from 'synthese') then
    for c in select * from hub_connexions where org_id = new.org_id and user_id = new.user_id and active and 'reunion' = any(evenements) loop
      perform hub_envoyer(c.id, 'reunion:' || new.doc_id, jsonb_build_object('evenement', 'reunion_synthese', 'hub', hub, 'salle', s.salle, 'projet', s.projet,
        'reunion', new.data->>'titre', 'date', new.data->>'date', 'lieu', new.data->>'lieu', 'synthese', new.data->>'synthese', 'decisions', coalesce(new.data->'decisions', '[]'::jsonb),
        'taches', (select coalesce(jsonb_agg(jsonb_build_object('id', x->>'tid', 'tache', x->>'tache', 'responsable', x->>'responsable', 'echeance', x->>'due', 'echeance_texte', x->>'echeance')), '[]'::jsonb) from jsonb_array_elements(todo) x)));
    end loop;
  end if;

  for t in select value from jsonb_array_elements(todo) loop
    if jsonb_typeof(t) <> 'object' or coalesce(t->>'tid', '') = '' then continue; end if;
    select value into o from jsonb_array_elements(vieux) where value->>'tid' = t->>'tid' limit 1;
    qui := nullif(t->>'respId', '')::uuid;
    prive := not coalesce(hub_meeting_shared(new.org_id, new.user_id, new.data), false);
    base := jsonb_build_object('hub', hub, 'id', t->>'tid', 'tache', t->>'tache', 'responsable', t->>'responsable', 'echeance', t->>'due', 'echeance_texte', t->>'echeance', 'infos', t->>'note',
      'reunion', new.data->>'titre', 'date_reunion', new.data->>'date', 'de', hub_nom(new.user_id));
    -- 2) une nouvelle tâche : chez son responsable (« pour moi ») et chez l'auteur de la réunion (« toutes »)
    if coalesce(t->>'done', 'false') <> 'true' then
      for c in select * from hub_connexions x where x.org_id = new.org_id and x.active and ((x.user_id = qui and 'tache_moi' = any(x.evenements)) or (x.user_id = new.user_id and 'tache_toutes' = any(x.evenements))) loop
        perform hub_envoyer(c.id, 'tache:' || (t->>'tid'), jsonb_build_object('evenement', 'tache_nouvelle') || base
          || case when prive and c.user_id <> new.user_id then '{}'::jsonb else jsonb_build_object('salle', s.salle, 'projet', s.projet) end);
      end loop;
    -- 3) une tâche terminée
    elsif o is not null and coalesce(o->>'done', 'false') <> 'true' then
      for c in select * from hub_connexions x where x.org_id = new.org_id and x.active and 'tache_faite' = any(x.evenements) and x.user_id in (qui, new.user_id) loop
        perform hub_envoyer(c.id, 'faite:' || (t->>'tid') || ':' || coalesce(t->>'doneAt', ''), jsonb_build_object('evenement', 'tache_terminee') || base);
      end loop;
    end if;
  end loop;
  return new;
exception when others then
  raise warning 'connexions : %', sqlerrm;   -- un outil mal branché n'empêche jamais d'enregistrer une réunion
  return new;
end $$;
drop trigger if exists hub_xconnexions on public.hub_docs;
create trigger hub_xconnexions after insert or update on public.hub_docs for each row execute function public.hub_connexions_declencher();

-- ---------- ce que l'application appelle ----------
create or replace function public.hub_connexions_liste(p_org uuid) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', c.id, 'outil', c.outil, 'cible', c.cible, 'fin', right(c.url, 6), 'evenements', c.evenements, 'active', c.active, 'dernier', c.dernier_envoi,
    'etat', (select case when r.status_code between 200 and 299 then 'ok' when r.id is not null then 'erreur' end from net._http_response r where r.id = c.derniere_requete)) order by c.created_at), '[]'::json)
  from hub_connexions c where c.org_id = p_org and c.user_id = auth.uid() and public.is_member(p_org)
$$;

create or replace function public.hub_connexion_ajouter(p_org uuid, p_outil text, p_cible text, p_url text, p_evenements text[]) returns uuid
language plpgsql security definer set search_path = public as $$
declare i uuid;
begin
  if not is_member(p_org) then raise exception 'hub'; end if;
  if not coalesce(hub_url_ok(p_outil, trim(p_url)), false) then raise exception 'adresse non reconnue'; end if;
  if coalesce(array_length(p_evenements, 1), 0) = 0 or not p_evenements <@ array['tache_moi', 'tache_toutes', 'tache_faite', 'reunion'] then raise exception 'événements'; end if;
  if (select count(*) from hub_connexions where org_id = p_org and user_id = auth.uid()) >= 10 then raise exception '10 connexions au maximum'; end if;
  insert into hub_connexions (org_id, user_id, outil, cible, url, evenements) values (p_org, auth.uid(), p_outil, left(trim(coalesce(p_cible, '')), 60), trim(p_url), p_evenements) returning id into i;
  return i;
end $$;

create or replace function public.hub_connexion_changer(p_id uuid, p_action text) returns boolean
language plpgsql security definer set search_path = public as $$
declare c hub_connexions;
begin
  select * into c from hub_connexions where id = p_id and user_id = auth.uid() and is_member(org_id);
  if c.id is null then return false; end if;
  if p_action = 'supprimer' then delete from hub_connexions where id = p_id;
  elsif p_action = 'pause' then update hub_connexions set active = false where id = p_id;
  elsif p_action = 'reprendre' then update hub_connexions set active = true where id = p_id;
  elsif p_action = 'tester' then
    if c.dernier_envoi > now() - interval '3 seconds' then return false; end if;
    perform hub_envoyer(p_id, null, jsonb_build_object('evenement', 'tache_nouvelle', 'test', true, 'hub', (select nom from organizations where id = c.org_id), 'id', 'test', 'tache', 'Tâche d''essai envoyée par Hub Universe',
      'responsable', hub_nom(auth.uid()), 'echeance', to_char(now() + interval '7 days', 'YYYY-MM-DD'), 'echeance_texte', 'dans 7 jours', 'infos', '', 'reunion', 'Réunion d''essai', 'date_reunion', now(), 'de', hub_nom(auth.uid()), 'salle', 'Salle d''essai', 'projet', ''));
  else return false; end if;
  return true;
end $$;

-- Quitter un hub coupe ses connexions
create or replace function public.hub_connexions_depart() returns trigger
language plpgsql security definer set search_path = public as $$
begin delete from hub_connexions where org_id = old.org_id and user_id = old.user_id; return old; end $$;
drop trigger if exists hub_connexions_depart on public.memberships;
create trigger hub_connexions_depart after delete on public.memberships for each row execute function public.hub_connexions_depart();

revoke all on function public.hub_url_ok(text, text), public.hub_envoyer(uuid, text, jsonb), public.hub_salle(uuid, uuid, text), public.hub_connexions_declencher(), public.hub_connexions_depart(),
  public.hub_connexions_liste(uuid), public.hub_connexion_ajouter(uuid, text, text, text, text[]), public.hub_connexion_changer(uuid, text) from public, anon, authenticated;
grant execute on function public.hub_connexions_liste(uuid), public.hub_connexion_ajouter(uuid, text, text, text, text[]), public.hub_connexion_changer(uuid, text) to authenticated;
