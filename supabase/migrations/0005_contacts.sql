-- Hub Universe — Lot 4 : les applis Contacts et Appels pro (fiches et journal d'appels, classés par salle)
-- À exécuter dans Supabase (SQL Editor) au moment de la mise en ligne. Ne supprime aucune donnée.
-- Les contacts sont rangés comme le reste de l'appli : par hub et par personne (chacun ne voit que les siens).
alter table public.hub_docs drop constraint if exists hub_docs_coll_check;
alter table public.hub_docs add constraint hub_docs_coll_check check (coll in ('projects', 'meetings', 'settings', 'contacts', 'calls'));
