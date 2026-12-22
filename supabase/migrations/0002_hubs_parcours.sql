-- Hub Universe — Lot 1 bis : parcours « rejoindre un hub », fonction de chacun, membres visibles
-- À exécuter dans Supabase (SQL Editor) après 0001. Ne supprime aucune donnée.

-- Ce que la personne fait dans le hub (ex. « Responsable communication »)
alter table public.memberships add column if not exists poste text check (poste is null or char_length(poste) <= 120);

-- Deux personnes partagent-elles au moins un hub ?
create or replace function public.shares_org(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from memberships a join memberships b on a.org_id = b.org_id
    where a.user_id = auth.uid() and b.user_id = p_user
  );
$$;

-- Les membres d'un même hub voient le prénom et le nom des autres
drop policy if exists "profil : co-membres lisent" on public.profiles;
create policy "profil : co-membres lisent" on public.profiles for select using (public.shares_org(id));

-- Chacun renseigne sa propre fonction dans un hub
create or replace function public.set_my_poste(p_org uuid, p_poste text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  update memberships set poste = nullif(trim(p_poste), '')
  where org_id = p_org and user_id = auth.uid();
  if not found then raise exception 'vous ne faites pas partie de ce hub'; end if;
end $$;

-- Aperçu d'invitation : dit aussi si la personne connectée fait déjà partie du hub
drop function if exists public.get_invitation_preview(text);
create function public.get_invitation_preview(p_token text)
returns table (org_nom text, org_type public.org_type, logo_url text, couleur text, valide boolean, deja_membre boolean, org_id uuid)
language sql stable security definer set search_path = public as $$
  select o.nom, o.type, o.logo_url, o.couleur,
         (not i.revoked and i.expires_at > now() and i.uses < i.max_uses),
         public.is_member(o.id),
         case when public.is_member(o.id) then o.id end
  from invitations i join organizations o on o.id = i.org_id
  where i.token = p_token;
$$;

-- Rejoindre : sans effet si on est déjà membre (le lien n'est pas « consommé »)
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
  insert into memberships (org_id, user_id, role) values (v_inv.org_id, v_uid, v_inv.role);
  update invitations set uses = uses + 1 where id = v_inv.id;
  insert into profiles (id, active_org_id) values (v_uid, v_inv.org_id)
    on conflict (id) do update set active_org_id = excluded.active_org_id;
  return v_inv.org_id;
end $$;

revoke all on function public.set_my_poste, public.accept_invitation from public, anon;
grant execute on function public.set_my_poste, public.accept_invitation to authenticated;
grant execute on function public.get_invitation_preview to anon, authenticated;
grant execute on function public.shares_org to authenticated;
