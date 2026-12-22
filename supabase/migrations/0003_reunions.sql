-- Hub Universe — Lot 2 : l'application de réunion dans chaque hub
-- À exécuter dans Supabase (SQL Editor) après 0002. Ne supprime aucune donnée.

-- Données de l'application de réunion (salles, projets, réunions, réglages),
-- rangées par hub et par personne : chacun retrouve ses réunions dans chacun de ses hubs.
create table if not exists public.hub_docs (
  org_id uuid not null references public.organizations on delete cascade,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  coll text not null check (coll in ('projects', 'meetings', 'settings')),
  doc_id text not null check (char_length(doc_id) between 1 and 120),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (org_id, user_id, coll, doc_id)
);

alter table public.hub_docs enable row level security;
drop policy if exists "docs : les miens dans mes hubs" on public.hub_docs;
create policy "docs : les miens dans mes hubs" on public.hub_docs for all
  using (user_id = auth.uid() and public.is_member(org_id))
  with check (user_id = auth.uid() and public.is_member(org_id));
grant select, insert, update, delete on public.hub_docs to authenticated;

-- Les administrateurs peuvent renommer leur hub (la règle existe déjà, rappel)
-- Nom d'usage du hub d'Erwan : le nom commercial plutôt que la raison sociale complète
update public.organizations set nom = 'Holy Shape'
  where id = '1c2520d3-575a-44d9-81bb-2aca9fa847e9' and nom = 'ERWAN HUGUET (HOLYSHAPE)';
