# Sécurité — correspondance OWASP Top 10 (2021)

| Risque | Mesures dans Cocon | Où |
| --- | --- | --- |
| **A01 Contrôle d'accès défaillant** | Chaque requête métier filtre par `userId` (pas d'IDOR) ; rôle admin vérifié côté serveur (`requireAdmin`) ; un admin ne peut ni se rétrograder ni se supprimer ; le dernier admin ne peut pas supprimer son compte ; fichiers servis uniquement à leur propriétaire | `modules/*/*.service.ts`, `plugins/request-context.ts` |
| **A02 Défaillances cryptographiques** | Argon2id (m=19 Mio, t=2, p=1) ; jetons de session et de réinitialisation de 256 bits, stockés **hachés** (SHA-256) ; jeton Linky chiffré en **AES-256-GCM** ; cookies `Secure` + préfixe `__Host-` en production ; HSTS | `lib/crypto.ts`, `lib/password-hasher.ts`, `deploy/nginx.conf` |
| **A03 Injection** | ORM paramétré (Drizzle) ; `LIKE` échappé ; validation Zod stricte de toutes les entrées (corps, paramètres, requêtes) ; e-mails HTML échappés ; React échappe le rendu | `lib/validation.ts`, `packages/shared/src/schemas` |
| **A04 Conception non sécurisée** | Pas d'énumération de comptes (« mot de passe oublié » répond toujours 202, en temps constant ; message de connexion identique) ; liens de réinitialisation à usage unique, valables 30 min, transmis dans le fragment `#` (absents des logs et du Referer) ; toutes les sessions révoquées après réinitialisation | `modules/auth` |
| **A05 Mauvaise configuration** | Variables d'environnement validées au démarrage (arrêt immédiat si invalides) ; Helmet (CSP `default-src 'none'` sur l'API) ; erreurs génériques sans pile d'appels ; limite de taille des requêtes (100 Ko JSON, 8 Mo par fichier) ; conteneurs non-root en lecture seule, base sur un réseau interne, pgAdmin limité à `127.0.0.1` | `config/env.ts`, `plugins/`, `docker-compose.prod.yml` |
| **A06 Composants vulnérables** | `npm audit --omit=dev` en CI ; dépendances à jour. Les alertes restantes concernent uniquement `drizzle-kit` (outil de développement) | `.github/workflows/ci.yml` |
| **A07 Identification et authentification** | Mots de passe de 12 à 128 caractères (ASVS 2.1) avec indicateur de robustesse ; verrouillage 15 min après 5 échecs ; limitation de débit (10 tentatives / 15 min sur les routes d'authentification) ; sessions serveur révocables (déconnexion, désactivation par un admin, changement de mot de passe) ; expiration glissante de 7 jours | `modules/auth`, `plugins/security.ts` |
| **A08 Intégrité des données et du logiciel** | Type de fichier vérifié sur les octets réels (liste blanche PDF/JPEG/PNG/WebP) ; noms de fichiers générés côté serveur ; empreinte SHA-256 des factures ; lockfile npm | `modules/invoices` |
| **A09 Journalisation et surveillance** | Journal d'audit (connexions, échecs, verrouillages, réinitialisations, actions admin) consultable dans l'espace admin ; logs sans cookie, en-tête `Authorization` ni mot de passe | `lib/audit.ts`, `app.ts` |
| **A10 SSRF** | Seul appel sortant : URL fixe de Conso API, paramètres encodés, délai maximal de 15 s | `modules/energy/conso-api.provider.ts` |

## CSRF

Double protection : cookie `SameSite=Strict` et vérification de l'en-tête `Origin` (ou `Sec-Fetch-Site`) sur toute requête mutante.

## XSS

Le cookie de session est `HttpOnly` (illisible en JavaScript) ; React échappe tout le contenu ; CSP stricte côté front (voir `deploy/nginx.conf`). Les factures sont servies avec une CSP `sandbox`, `nosniff` et `Cache-Control: no-store`.

Le script qui applique le thème avant le premier affichage est un fichier externe (`/theme-init.js`) : la CSP peut interdire tout script inline (`script-src 'self'`).

## Service worker

Il ne met en cache que les fichiers statiques de l'application, **jamais les réponses de l'API** : aucune donnée personnelle n'est stockée hors ligne sur l'appareil.

## RGPD

- Suppression du compte par l'utilisateur, avec effacement des données et des fichiers.
- Déconnecter le compteur supprime toutes les données de consommation.
- Polices auto-hébergées : aucun appel à un CDN tiers.
- Lecture des factures en local sur le serveur, sans service d'OCR externe.

## Pistes d'amélioration

- Vérification de l'adresse e-mail à l'inscription (aujourd'hui, l'inscription signale si l'adresse existe déjà ; ce point est atténué par la limitation de débit).
- Double authentification (TOTP ou passkeys / WebAuthn).
- Contrôle des mots de passe compromis (API Have I Been Pwned, k-anonymity).
- Antivirus (ClamAV) sur les fichiers envoyés.
- Stockage objet chiffré (S3 avec SSE) à la place du disque local.
