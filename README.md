# Hub Universe — App Réunion (V1)

Application web (Next.js + Supabase, hébergée sur Vercel) pour enregistrer ses réunions, obtenir la synthèse et suivre les actions, par organisation › salle de réunion › projet.

Ce premier lot contient **l'inscription** :

- connexion **Apple**, **Google** ou **code à 6 chiffres reçu par mail** (pas de mot de passe, pas de SMS) ;
- choix **entreprise / association / particulier** ;
- recherche de l'entreprise ou de l'association par **nom, SIRET ou RNA** dans l'annuaire public de l'État, fiche remplie automatiquement ;
- création de l'organisation, dont la personne devient **administrateur** ;
- **lien d'invitation** à partager par WhatsApp, SMS, mail ou n'importe quelle appli (partage natif du téléphone) ;
- page d'invitation : la personne invitée crée son compte gratuit et rejoint l'organisation en un geste.

## Mise en route

### 1. Supabase

1. Créez un projet Supabase, **région Europe** (Paris ou Francfort).
2. Dans **SQL Editor**, exécutez `supabase/migrations/0001_inscription.sql`.
3. **Authentication › Providers** :
   - **Email** : activé. Dans **Authentication › Email Templates › Magic Link**, mettez le code dans le message avec `{{ .Token }}` (sinon les gens reçoivent un lien au lieu d'un code).
   - **Google** : activez-le avec un identifiant OAuth créé dans Google Cloud Console.
   - **Apple** : activez-le avec un Service ID Apple (compte Apple Developer nécessaire).
4. **Authentication › URL Configuration** :
   - Site URL : l'adresse Vercel (ex. `https://app-reunion.vercel.app`) ;
   - Redirect URLs : `https://app-reunion.vercel.app/auth/callback` et `http://localhost:3000/auth/callback`.

### 2. Variables d'environnement

Copiez `.env.example` en `.env.local` (et ajoutez les mêmes variables dans Vercel › Settings › Environment Variables) :

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

### 3. Lancer

```
npm install
npm run dev
```

Puis ouvrez http://localhost:3000.

### 4. Mise à jour du 24 décembre 2026 (équipe, connexions, jumeau, notifications)

1. **Supabase › SQL Editor** : exécutez dans l'ordre `0009_salles_partagees.sql`, `0010_connexions.sql`, `0011_jumeaux.sql` et `0012_push.sql`.
   Après `0009`, les salles et réunions déjà marquées « Équipe » (anciennement « Public ») deviennent réellement visibles par les membres du hub.
2. **Notifications sur téléphone et ordinateur** (facultatif) :
   - créez une paire de clés avec `npx web-push generate-vapid-keys` ;
   - dans Vercel › Environment Variables : `NEXT_PUBLIC_VAPID_KEY`, `VAPID_PRIVATE_KEY` et `PUSH_SECRET` (un long code au hasard), puis redéployez ;
   - dans Supabase, enregistrez l'adresse et le même code : `insert into app_reglages values ('push_url', 'https://www.hub-universe.fr/api/push'), ('push_secret', '<le même code>') on conflict (cle) do update set valeur = excluded.valeur;`
3. **IA** : `ANTHROPIC_API_KEY` (synthèses, préparation, jumeau) et `OPENAI_API_KEY` (transcription audio) dans Vercel. Limite : 300 appels par personne et par jour.

Aucune clé ne doit être écrite dans ce dépôt.

## Structure

| Chemin | Rôle |
| --- | --- |
| `app/connexion` | Écran de connexion (Apple, Google, code par mail) |
| `app/auth/callback` | Retour d'Apple / Google |
| `app/bienvenue` | Parcours d'inscription en 3 étapes |
| `app/api/entreprises` | Recherche dans l'annuaire public des entreprises et associations |
| `app/invitation/[token]` | Page d'un lien d'invitation |
| `app/app` | Accueil provisoire (organisations, invitations) |
| `supabase/migrations` | Tables, règles d'accès (RLS) et fonctions |

## Sécurité

Les règles d'accès sont dans la base : une personne ne voit que les organisations dont elle est membre, seuls les administrateurs créent des invitations ou changent les rôles, et personne ne peut s'ajouter à une organisation sans invitation valide.

## À venir

- **Face ID** (clé d'accès / passkey) proposé après la première connexion.
- Changement d'organisation dans l'en-tête, aux couleurs de l'organisation active.
- Salles de réunion, projets, enregistrement, synthèse et actions.

## Agendas (plusieurs comptes Google, plusieurs agendas, liens iCal)

- Google : `/api/google/connect?quoi=agenda` (lecture seule, `calendar.readonly`), même adresse de retour que Gmail (`/api/google/callback`), mêmes clés `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET`.
- À faire une fois dans Google Cloud, sur le projet de ces clés : activer « Google Calendar API », et ajouter le droit `calendar.readonly` à l'écran d'autorisation. Tant que l'application Google est « en test », seuls les utilisateurs de test peuvent se connecter, et l'autorisation expire au bout de 7 jours.
- Les jetons sont chiffrés et rangés dans les réglages de la personne (`hub_docs`, `settings/google-agenda`) : aucune migration SQL à passer. Changer `GOOGLE_CLIENT_SECRET` oblige chacun à se reconnecter.
- Outlook, iCloud, autre : autant de liens iCal que voulu, lus par `/api/ical` (`lib/ical.ts` gère fuseaux, répétitions, exceptions, journées entières).
