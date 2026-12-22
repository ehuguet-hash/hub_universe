-- App Réunion V1 — Lot 1 : inscription, organisations, membres, invitations
-- À exécuter dans Supabase (SQL Editor) ou avec `supabase db push`.

do $$ begin
  create type public.org_type as enum ('entreprise', 'association', 'particulier');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.member_role as enum ('admin', 'membre', 'invite');
exception when duplicate_object then null; end $$;

-- Profils : un par utilisateur, créé automatiquement à l'inscription
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  prenom text,
  nom text,
  active_org_id uuid,
  created_at timestamptz not null default now()
);

-- Organisations (compte mère) : entreprise, association ou particulier
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  type public.org_type not null,
  nom text not null check (char_length(nom) between 1 and 200),
  siren text,
  siret text,
  rna text,
  adresse text,
  code_naf text,
  activite text,
  logo_url text,
  couleur text not null default '#b8f5d0',
  created_by uuid references auth.users on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

-- Une personne peut appartenir à plusieurs organisations
create table if not exists public.memberships (
  org_id uuid not null references public.organizations on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role public.member_role not null default 'membre',
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

-- Liens d'invitation partageables (WhatsApp, SMS, mail…)
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', '') || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8),
  role public.member_role not null default 'membre',
  created_by uuid references auth.users on delete set null default auth.uid(),
  expires_at timestamptz not null default now() + interval '14 days',
  max_uses int not null default 50,
  uses int not null default 0,
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles
  drop constraint if exists profiles_active_org_fk,
  add constraint profiles_active_org_fk foreign key (active_org_id)
  references public.organizations on delete set null;

-- Fonctions d'aide pour les règles d'accès
create or replace function public.is_member(p_org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where org_id = p_org and user_id = auth.uid());
$$;

create or replace function public.is_admin(p_org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where org_id = p_org and user_id = auth.uid() and role = 'admin');
$$;

-- Règles d'accès (RLS) : chacun ne voit que ses organisations
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.invitations enable row level security;

drop policy if exists "profil : lire le sien" on public.profiles;
create policy "profil : lire le sien" on public.profiles for select using (id = auth.uid());
drop policy if exists "profil : modifier le sien" on public.profiles;
create policy "profil : modifier le sien" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "profil : créer le sien" on public.profiles;
create policy "profil : créer le sien" on public.profiles for insert with check (id = auth.uid());

drop policy if exists "orga : membres lisent" on public.organizations;
create policy "orga : membres lisent" on public.organizations for select using (public.is_member(id));
drop policy if exists "orga : admins modifient" on public.organizations;
create policy "orga : admins modifient" on public.organizations for update using (public.is_admin(id)) with check (public.is_admin(id));

drop policy if exists "membres : membres lisent" on public.memberships;
create policy "membres : membres lisent" on public.memberships for select using (public.is_member(org_id));
drop policy if exists "membres : admins changent les rôles" on public.memberships;
create policy "membres : admins changent les rôles" on public.memberships for update using (public.is_admin(org_id)) with check (public.is_admin(org_id));
drop policy if exists "membres : admin retire, ou je pars" on public.memberships;
create policy "membres : admin retire, ou je pars" on public.memberships for delete using (public.is_admin(org_id) or user_id = auth.uid());

drop policy if exists "invitations : admins" on public.invitations;
create policy "invitations : admins" on public.invitations for all using (public.is_admin(org_id)) with check (public.is_admin(org_id));

-- Profil créé automatiquement (prénom / nom repris d'Apple ou Google quand ils sont fournis)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare full_name text := coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', '');
begin
  insert into profiles (id, prenom, nom)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'given_name', nullif(split_part(full_name, ' ', 1), '')),
    coalesce(new.raw_user_meta_data->>'family_name', nullif(substr(full_name, length(split_part(full_name, ' ', 1)) + 2), ''))
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Création d'une organisation + l'utilisateur en devient admin, en une seule opération
create or replace function public.create_organization(
  p_type public.org_type, p_nom text,
  p_siren text default null, p_siret text default null, p_rna text default null,
  p_adresse text default null, p_code_naf text default null, p_activite text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_org uuid; v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non connecté'; end if;
  insert into organizations (type, nom, siren, siret, rna, adresse, code_naf, activite, created_by)
  values (p_type, trim(p_nom), p_siren, p_siret, p_rna, p_adresse, p_code_naf, p_activite, v_uid)
  returning id into v_org;
  insert into memberships (org_id, user_id, role) values (v_org, v_uid, 'admin');
  insert into profiles (id, active_org_id) values (v_uid, v_org)
    on conflict (id) do update set active_org_id = excluded.active_org_id;
  return v_org;
end $$;

-- Lien d'invitation (admins seulement)
create or replace function public.create_invitation(p_org uuid, p_role public.member_role default 'membre')
returns text
language plpgsql security definer set search_path = public as $$
declare v_token text;
begin
  if not public.is_admin(p_org) then raise exception 'réservé aux administrateurs'; end if;
  insert into invitations (org_id, role, created_by) values (p_org, p_role, auth.uid())
  returning token into v_token;
  return v_token;
end $$;

-- Aperçu d'une invitation (visible avec le lien, même avant connexion)
create or replace function public.get_invitation_preview(p_token text)
returns table (org_nom text, org_type public.org_type, logo_url text, couleur text, valide boolean)
language sql stable security definer set search_path = public as $$
  select o.nom, o.type, o.logo_url, o.couleur,
         (not i.revoked and i.expires_at > now() and i.uses < i.max_uses)
  from invitations i join organizations o on o.id = i.org_id
  where i.token = p_token;
$$;

-- Accepter une invitation
create or replace function public.accept_invitation(p_token text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_inv invitations%rowtype; v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non connecté'; end if;
  select * into v_inv from invitations where token = p_token for update;
  if not found or v_inv.revoked or v_inv.expires_at <= now() or v_inv.uses >= v_inv.max_uses then
    raise exception 'invitation expirée ou invalide';
  end if;
  insert into memberships (org_id, user_id, role) values (v_inv.org_id, v_uid, v_inv.role)
    on conflict (org_id, user_id) do nothing;
  update invitations set uses = uses + 1 where id = v_inv.id;
  insert into profiles (id, active_org_id) values (v_uid, v_inv.org_id)
    on conflict (id) do update set active_org_id = excluded.active_org_id;
  return v_inv.org_id;
end $$;

revoke all on function public.create_organization, public.create_invitation, public.accept_invitation from public, anon;
grant execute on function public.create_organization, public.create_invitation, public.accept_invitation to authenticated;
grant execute on function public.get_invitation_preview to anon, authenticated;
