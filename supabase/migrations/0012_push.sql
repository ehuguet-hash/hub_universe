-- Notifications sur le téléphone et l'ordinateur, même quand l'application est fermée.
-- À exécuter dans Supabase (SQL Editor) après 0011, puis enregistrer l'adresse et le code secret (voir README).
create table if not exists public.hub_push (
  endpoint text primary key check (endpoint ~ '^https://([a-z0-9-]+\.)*(googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)/' and char_length(endpoint) <= 1000),
  user_id uuid not null references auth.users on delete cascade,
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);
create index if not exists hub_push_user on public.hub_push (user_id);
create table if not exists public.app_reglages (cle text primary key, valeur text not null);
alter table public.hub_push enable row level security;
alter table public.app_reglages enable row level security;
revoke all on public.hub_push, public.app_reglages from anon, authenticated;

create or replace function public.hub_push_activer(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'connexion'; end if;
  insert into hub_push (endpoint, user_id, p256dh, auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth)
    on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
  delete from hub_push where user_id = auth.uid() and endpoint not in (select endpoint from hub_push where user_id = auth.uid() order by created_at desc limit 10);
end $$;
create or replace function public.hub_push_couper(p_endpoint text) returns void
language sql security definer set search_path = public as $$ delete from hub_push where endpoint = p_endpoint and user_id = auth.uid() $$;

-- Chaque nouvelle notification part vers les appareils de la personne
create or replace function public.hub_push_envoyer() returns trigger
language plpgsql security definer set search_path = public as $$
declare adr text; code text; abos jsonb; titre text;
begin
  select valeur into adr from app_reglages where cle = 'push_url';
  select valeur into code from app_reglages where cle = 'push_secret';
  if adr is null or code is null then return new; end if;
  select jsonb_agg(jsonb_build_object('endpoint', endpoint, 'keys', jsonb_build_object('p256dh', p256dh, 'auth', auth))) into abos from hub_push where user_id = new.user_id;
  if abos is null then return new; end if;
  titre := case new.kind when 'tache' then new.de || ' vous confie une tâche' when 'relance' then 'Rappel : tâche à faire' when 'fait' then new.de || ' a terminé une tâche'
    when 'validation' then new.de || case when new.reunion = 'Demande d''avis' then ' demande votre avis' else ' vous demande de valider' end when 'reponse' then new.de || ' a répondu' when 'acces' then 'Accès à votre jumeau' else 'Hub Universe' end;
  perform net.http_post(url := adr, body := jsonb_build_object('abonnements', abos, 'titre', titre, 'texte', new.texte, 'org', new.org_id, 'id', new.id, 'important', new.kind = 'validation'),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hub-secret', code), timeout_milliseconds := 5000);
  return new;
exception when others then
  raise warning 'push : %', sqlerrm; return new;
end $$;
drop trigger if exists hub_push_envoyer on public.hub_notifs;
create trigger hub_push_envoyer after insert on public.hub_notifs for each row execute function public.hub_push_envoyer();
revoke all on function public.hub_push_envoyer(), public.hub_push_activer(text, text, text), public.hub_push_couper(text) from public, anon, authenticated;
grant execute on function public.hub_push_activer(text, text, text), public.hub_push_couper(text) to authenticated;
