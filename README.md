# 🏡 Cocon

> Suivre ses dépenses mensuelles récurrentes (abonnements, assurances, loyer, énergie…) dans une application mignonne, colorée et facile à lire.

**Identité visuelle** : violet acide `#7b2cf5`, citron vert acide `#c8f53b`, rose bonbon et fond lavande, titres arrondis en Fredoka. Tous les contrastes texte/fond sont calculés et respectent WCAG AA, en clair comme en sombre.

Cocon est une **PWA mobile first** (installable sur l'écran d'accueil, utilisable hors ligne pour l'interface) écrite en **React + TypeScript**, avec une API **Fastify + PostgreSQL**.

| Mon mois | Import de facture | Énergie | Mode sombre |
| --- | --- | --- | --- |
| Budget lissé, montant réellement prélevé, répartition par catégorie, tendance sur 6 mois | Le PDF est lu côté serveur : fournisseur, catégorie et montant sont proposés puis validés par l'utilisateur | Linky (via Conso API) ou relevés d'index manuels, coût estimé | Thème clair, sombre ou automatique |

<p align="center">
  <img src="docs/captures/bienvenue.png" width="200" alt="Écran de bienvenue">
  <img src="docs/captures/facture.png" width="200" alt="Vérification d'une facture lue automatiquement">
  <img src="docs/captures/mois-sombre.png" width="200" alt="Tableau de bord du mois en mode sombre">
  <img src="docs/captures/linky-tuto.png" width="200" alt="Tutoriel de connexion du compteur Linky">
</p>

## ✨ Fonctionnalités

- **Premier paramétrage guidé** (`/bienvenue`) : envoi des factures PDF (plusieurs à la fois, vérifiées l'une après l'autre), lecture automatique du montant et du fournisseur, puis suggestions en un tap pour ce qui n'a pas de facture (loyer, mutuelle, salle de sport…).
- **Dépenses récurrentes** : mensuelles, bimestrielles, trimestrielles, semestrielles ou annuelles, avec début et fin. Deux montants par mois : le **budget lissé** (une assurance annuelle de 240 € compte 20 €/mois) et le montant **réellement prélevé** ce mois-ci.
- **Dépenses ponctuelles par mois** : bouton `+` sur l'écran « Mon mois ».
- **Factures** : stockage privé, rattachement à une dépense, consultation et suppression.
- **Compteur électrique** : **chaque compte connecte son propre Linky avec sa clé personnelle**, grâce à un tutoriel guidé en 4 étapes dans l'onglet Énergie (PRM → compte Enedis → clé Conso API → prix du kWh), avec FAQ et mise à jour de la clé sans perdre l'historique. Relevés manuels possibles. Voir [docs/ENERGIE.md](docs/ENERGIE.md).
- **Comptes** : inscription, connexion, déconnexion, changement de mot de passe, **mot de passe oublié** par e-mail, suppression du compte (RGPD).
- **Espace admin** (`/admin`) : statistiques, recherche, activation/désactivation, promotion admin, envoi d'un lien de réinitialisation, suppression, **journal de sécurité**.
- **PWA** : manifeste, icônes, service worker (Workbox), invite d'installation, mise à jour signalée par une notification.

## 🧰 Stack et librairies proposées

### Front — `apps/web`

| Besoin | Librairie | Pourquoi ce choix |
| --- | --- | --- |
| Build et dev | **Vite 8** | Démarrage instantané, build rapide, écosystème de plugins |
| UI | **React 19** + TypeScript strict | Demandé, typage de bout en bout |
| PWA | **vite-plugin-pwa** (Workbox) | Manifeste, service worker, mises à jour et précache sans configuration manuelle |
| Style | **Tailwind CSS 4** + `tailwind-merge` | Mobile first natif, design tokens en variables CSS (thèmes clair et sombre) |
| Composants accessibles | **Radix UI** (Dialog) | Focus piégé, Échap, ARIA corrects ; base des panneaux glissants (bottom sheets) |
| Animations | **Motion** (ex-Framer Motion) | Transitions à ressort, respect automatique de `prefers-reduced-motion` |
| Données serveur | **TanStack Query** | Cache, invalidation, états de chargement et d'erreur |
| Formulaires | **React Hook Form** + **Zod** | Mêmes schémas de validation que l'API (package partagé) |
| Graphiques | **Recharts** | Léger à intégrer, infobulles, thémable via variables CSS |
| Icônes | **lucide-react** | Trait arrondi et chaleureux, tree-shakable |
| Notifications | **sonner** | Toasts élégants et accessibles (`aria-live`) |
| Typographies | **Fredoka** (titres) + **Nunito** (texte), auto-hébergées via Fontsource | Rondes et mignonnes, sans appel à Google Fonts (RGPD) |
| Routage | **React Router 7** | Standard, découpage du code par écran |

Alternatives possibles : **shadcn/ui** (si tu veux plus de composants prêts à l'emploi sur la même base Radix + Tailwind), **Chart.js** à la place de Recharts, **TanStack Router** pour un routage entièrement typé.

### API — `apps/api`

| Besoin | Librairie |
| --- | --- |
| Serveur HTTP | **Fastify 5** (+ `@fastify/helmet`, `cors`, `cookie`, `rate-limit`, `multipart`) |
| Base de données | **PostgreSQL 16** + **Drizzle ORM** (requêtes typées, migrations SQL versionnées) |
| Mots de passe | **argon2** (Argon2id, paramètres OWASP) |
| Validation | **Zod 4** (schémas partagés avec le front) |
| E-mails | **Nodemailer** (Mailpit en développement) |
| Lecture des factures PDF | **unpdf** (pdf.js) + heuristiques maison, sans service tiers |
| Détection du type de fichier | **file-type** (octets réels, pas l'extension) |
| Tests | **Vitest** (tests d'intégration sur une vraie base PostgreSQL) |

Alternative « clé en main » : **Supabase** (auth, stockage, Row Level Security) remplacerait l'API maison, mais avec moins de contrôle sur la sécurité et l'admin. C'est pour ça que j'ai choisi une API dédiée.

## 🏗️ Architecture

```
cocon/
├── packages/shared/        # Domaine + schémas Zod + DTO partagés (source unique de vérité)
├── apps/api/               # API Fastify
│   └── src/
│       ├── config/         # Variables d'environnement validées au démarrage
│       ├── db/             # Schéma Drizzle, migrations, seed admin
│       ├── lib/            # Briques techniques derrière des interfaces (hash, mail, stockage, crypto, audit)
│       ├── plugins/        # Sécurité, cookie de session, gestion d'erreurs, contrôle d'accès
│       ├── modules/        # auth · expenses · summary · invoices · energy · admin (routes + services)
│       └── container.ts    # Racine de composition (injection de dépendances)
├── apps/web/               # PWA React
│   └── src/
│       ├── components/     # UI (Button, Field, Sheet…), layout, graphiques
│       ├── features/       # Un dossier par écran ou domaine
│       ├── lib/            # Client API, requêtes, formatage, thème
│       └── pwa/            # Service worker, invite d'installation
├── deploy/                 # Reverse proxy HTTPS d'exemple, configuration pgAdmin
├── docker-compose.prod.yml # Application complète conteneurisée
└── docs/                   # Sécurité (OWASP), faisabilité Linky
```

**Principes SOLID et DRY appliqués**

- **S** : routes (HTTP) / services (métier) / dépôts techniques séparés ; un module par domaine.
- **O** : nouveau fournisseur d'énergie ou extracteur de facture = nouvelle classe, sans modifier l'existant (`EnergyDataProvider`, `TextExtractor`, `KNOWN_PROVIDERS`).
- **L / I** : petites interfaces (`PasswordHasher`, `Mailer`, `FileStorage`, `SecretBox`) aux implémentations interchangeables (les tests utilisent des versions en mémoire).
- **D** : les services reçoivent leurs dépendances par constructeur ; seul `container.ts` choisit les implémentations concrètes.
- **DRY** : schémas Zod, catégories, fréquences, calculs (lissage, échéances) et DTO définis une seule fois dans `@cocon/shared`, utilisés par le front et l'API.

## 🚀 Démarrer en local

Prérequis : Node ≥ 22, Docker (ou un PostgreSQL local).

```bash
npm install
```

```bash
docker compose up -d   # PostgreSQL + Mailpit (boîte mail de test sur http://localhost:8025)
```

```bash
cp apps/api/.env.example apps/api/.env
```

Dans `apps/api/.env`, renseigne `ENCRYPTION_KEY` (génère-la avec `openssl rand -base64 32`) et `ADMIN_PASSWORD` (12 caractères minimum). Ensuite :

```bash
npm run db:migrate
```

```bash
npm run db:seed        # crée le compte administrateur
```

```bash
npm run dev            # API sur :3000 + front sur http://localhost:5173
```

Les e-mails « mot de passe oublié » arrivent dans Mailpit. Si `SMTP_URL` est vide, ils s'affichent dans les logs de l'API.

### Scripts

| Commande | Effet |
| --- | --- |
| `npm run dev` | API + front en mode développement |
| `npm test` | Tests de tous les packages (l'API a besoin de la base `cocon_test`, ou de `TEST_DATABASE_URL`) |
| `npm run typecheck` | Vérification TypeScript |
| `npm run build` | Build de production (front PWA + bundle API) |
| `npm run db:generate -w @cocon/api` | Génère une migration après modification de `schema.ts` |

Pour la base de test : `createdb -O cocon cocon_test` (ou `docker compose exec db createdb -U cocon cocon_test`).

## 🐳 Déploiement avec Docker (tout conteneurisé)

Toute l'application tourne dans Docker grâce à `docker-compose.prod.yml` :

| Service | Image | Rôle |
| --- | --- | --- |
| `db` | `postgres:16-alpine` | Base de données (volume persistant, aucun port publié) |
| `api` | `cocon-api` (`apps/api/Dockerfile`) | API Fastify ; applique les migrations au démarrage |
| `web` | `cocon-web` (`apps/web/Dockerfile`) | nginx : sert la PWA et relaie `/api` vers l'API (même origine) |
| `seed` | `cocon-api` | Crée le compte administrateur (à lancer une fois) |
| `pgadmin` | `dpage/pgadmin4` | Interface web pour explorer la base (optionnel) |

**1. Préparer les secrets**

```bash
cp .env.prod.example .env.prod
```

Remplis `.env.prod` : `POSTGRES_PASSWORD` (`openssl rand -hex 24`), `ENCRYPTION_KEY` (`openssl rand -base64 32`), `ADMIN_PASSWORD`, et `APP_ORIGIN` (l'URL exacte de l'application dans le navigateur).

**2. Construire et démarrer**

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

**3. Créer le compte administrateur (une seule fois)**

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod run --rm seed
```

L'application est disponible sur http://localhost:8080.

### Explorer la base avec pgAdmin

phpMyAdmin ne fonctionne qu'avec MySQL. Pour PostgreSQL, l'équivalent est **pgAdmin**, déjà préconfiguré avec le serveur « Cocon ». Il ne démarre qu'à la demande :

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod --profile tools up -d pgadmin
```

Ouvre http://127.0.0.1:5050, connecte-toi avec `PGADMIN_EMAIL` / `PGADMIN_PASSWORD`, puis déplie *Cocon* : le mot de passe demandé est `POSTGRES_PASSWORD`. Les tables sont dans *Databases → cocon → Schemas → public → Tables*. Pour l'arrêter : `docker compose -f docker-compose.prod.yml stop pgadmin`.

> pgAdmin n'est publié que sur `127.0.0.1` : il n'est pas accessible depuis Internet. Sur un serveur distant, passe par un tunnel SSH (`ssh -L 5050:127.0.0.1:5050 mon-serveur`).

### À quoi sert `ENCRYPTION_KEY` ?

Elle chiffre (AES-256-GCM) les **clés Linky** que les utilisateurs collent dans le tutoriel Énergie. Même si la base fuite, ces clés restent illisibles. Sauvegarde-la et **ne la change jamais en production** : les clés déjà enregistrées deviendraient indéchiffrables et chaque utilisateur devrait refaire « Mettre à jour ma clé ». Les mots de passe, eux, sont hachés avec Argon2 et n'en dépendent pas.

### Mise en production

- Place un **proxy HTTPS** (Caddy, Traefik, nginx…) devant le port 8080 : en production, le cookie de session est `Secure` et n'est envoyé qu'en HTTPS (seul `localhost` fait exception).
- Les données persistent dans les volumes `db-data` (base) et `uploads` (factures) : pense à les sauvegarder.
- Durcissement appliqué : utilisateurs non-root, système de fichiers en lecture seule, `no-new-privileges`, base isolée sur un réseau interne (le front ne peut joindre que l'API), en-têtes de sécurité et CSP stricte servis par nginx.
- La CI construit les images et démarre la pile complète à chaque push.

## 🔐 Sécurité et accessibilité

- Correspondance OWASP Top 10 détaillée dans [docs/SECURITE.md](docs/SECURITE.md).
- Accessibilité (objectif WCAG 2.2 AA) : contrastes vérifiés, libellés et erreurs reliés aux champs, lien d'évitement, focus visible, navigation au clavier, panneaux modaux Radix, graphiques avec vue tableau, couleur jamais seule porteuse d'information, mouvements réduits respectés, cibles tactiles ≥ 44 px.

## 🌿 Branches

- `main` : version stable, déployable.
- `develop` : intégration continue des fonctionnalités. Les branches `feature/*` partent de `develop` et y reviennent par pull request.
