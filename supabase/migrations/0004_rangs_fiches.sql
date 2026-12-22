-- Hub Universe — Lot 3 : rangs dans le hub, fiche de contact partagée entre membres
-- À exécuter dans Supabase (SQL Editor) après 0003. Ne supprime aucune donnée.

-- Rangs proposés dans chaque hub (personnalisables par les administrateurs)
alter table public.organizations
  add column if not exists rangs text[] not null default array['Dirigeant', 'Administrateur', 'Manager', 'Salarié'];

-- Rang de chaque membre (affiché partout, sert aussi d'étiquette de recherche)
alter table public.memberships add column if not exists rang text check (rang is null or char_length(rang) <= 60);
update public.memberships m set rang = case
    when m.user_id = (select o.created_by from public.organizations o where o.id = m.org_id) then 'Dirigeant'
    when m.role = 'admin' then 'Administrateur'
    else 'Salarié' end
  where m.rang is null;

-- Coordonnées que chacun choisit de partager avec les membres de ses hubs
alter table public.profiles
  add column if not exists email_contact text check (email_contact is null or char_length(email_contact) <= 200),
  add column if not exists telephone text check (telephone is null or char_length(telephone) <= 40),
  add column if not exists linkedin text check (linkedin is null or char_length(linkedin) <= 300);

-- Le créateur d'un hub en est le Dirigeant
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
  insert into memberships (org_id, user_id, role, rang) values (v_org, v_uid, 'admin', 'Dirigeant');
  insert into profiles (id, active_org_id) values (v_uid, v_org)
    on conflict (id) do update set active_org_id = excluded.active_org_id;
  return v_org;
end $$;

-- Une personne qui rejoint par invitation arrive comme Salarié (le dirigeant peut changer son rang)
create or replace function public.accept_invitation(p_token text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_inv invitations%rowtype; v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non connecté'; end if;
  select * into v_inv from invitations where token = p_token for update;
  if not found then raise exception 'invitation invalide'; end if;
  if exists (select 1 from memberships where org_id = v_inv.org_id and user_id = v_uid) then
    update profiles set active_org_id = v_inv.org_id where id = v_uid;
    return v_inv.org_id;
  end if;
  if v_inv.revoked or v_inv.expires_at <= now() or v_inv.uses >= v_inv.max_uses then
    raise exception 'invitation expirée ou invalide';
  end if;
  insert into memberships (org_id, user_id, role, rang)
    values (v_inv.org_id, v_uid, v_inv.role, case when v_inv.role = 'admin' then 'Administrateur' else 'Salarié' end);
  update invitations set uses = uses + 1 where id = v_inv.id;
  insert into profiles (id, active_org_id) values (v_uid, v_inv.org_id)
    on conflict (id) do update set active_org_id = excluded.active_org_id;
  return v_inv.org_id;
end $$;

-- Donner un rang à un membre (administrateurs). Dirigeant et Administrateur ont les droits d'administration.
create or replace function public.set_member_rang(p_org uuid, p_user uuid, p_rang text) returns void
language plpgsql security definer set search_path = public as $$
declare v_rang text := nullif(trim(p_rang), ''); v_admin boolean;
begin
  if not public.is_admin(p_org) then raise exception 'réservé aux administrateurs'; end if;
  if v_rang is null or char_length(v_rang) > 60 then raise exception 'rang invalide'; end if;
  v_admin := v_rang in ('Dirigeant', 'Administrateur');
  if not v_admin and (select count(*) from memberships where org_id = p_org and role = 'admin' and user_id <> p_user) = 0 then
    raise exception 'il faut au moins un administrateur dans le hub';
  end if;
  update memberships set rang = v_rang, role = case when v_admin then 'admin'::member_role else 'membre'::member_role end
    where org_id = p_org and user_id = p_user;
  update organizations set rangs = array_append(rangs, v_rang) where id = p_org and not (v_rang = any(rangs));
end $$;

-- Ajouter un rang personnalisé au hub (administrateurs)
create or replace function public.add_rang(p_org uuid, p_rang text) returns void
language plpgsql security definer set search_path = public as $$
declare v_rang text := nullif(trim(p_rang), '');
begin
  if not public.is_admin(p_org) then raise exception 'réservé aux administrateurs'; end if;
  if v_rang is null or char_length(v_rang) > 60 then raise exception 'rang invalide'; end if;
  update organizations set rangs = array_append(rangs, v_rang) where id = p_org and not (v_rang = any(rangs));
end $$;

revoke all on function public.set_member_rang, public.add_rang, public.create_organization, public.accept_invitation from public, anon;
grant execute on function public.set_member_rang, public.add_rang, public.create_organization, public.accept_invitation to authenticated;
