# Connexion au compteur d'électricité — étude de faisabilité

**Verdict : faisable.** Deux modes sont implémentés (Linky via Conso API et relevés manuels), et l'architecture permet d'en ajouter d'autres sans toucher au reste (`EnergyDataProvider`).

## Options étudiées

| Option | Pour qui | Données | Effort / contraintes | Statut |
| --- | --- | --- | --- | --- |
| **Conso API** ([conso.boris.sh](https://conso.boris.sh)) | Particuliers (usage personnel) | Consommation journalière Linky (J-1) | Gratuit. L'utilisateur donne son consentement Enedis, puis colle son jeton et son PRM dans Cocon | ✅ Implémenté |
| **Relevés manuels** | Tout le monde (y compris compteurs non communicants) | Index saisi à la main, réparti par jour | Aucune contrainte | ✅ Implémenté |
| **Enedis Data Connect** (API officielle) | Application ouverte au public à grande échelle | Journalier, courbe de charge 30 min, puissance max | Nécessite une **personne morale** (SIRET), un contrat de partenariat et une homologation Enedis. Consentement OAuth2 par client | 🔜 Ajouter un `EnedisDataConnectProvider` quand l'application sera commercialisée |
| **TIC locale** (télé-information client) | Utilisateurs équipés de domotique | Temps réel | Module matériel (ex. ZLinky_TIC en Zigbee, dongle USB) + Home Assistant, puis envoi vers l'API Cocon | 💡 Piste future (endpoint d'ingestion) |
| **Gaz (GRDF ADICT)** | Utilisateurs de gaz | Consommation quotidienne | Même logique d'habilitation que Data Connect | 💡 Piste future |

## Fonctionnement actuel : une clé par compte

Chaque compte Cocon renseigne **sa propre clé** : rien n'est partagé entre comptes, et deux comptes peuvent suivre le même compteur, chacun avec sa clé. Un **tutoriel guidé** est intégré à l'onglet **Énergie** (`LinkyWizard.tsx`) :

| Étape | Contenu du tutoriel | Vérification |
| --- | --- | --- |
| 1. Ton numéro PRM | Où le trouver : facture, écran du Linky (touche « + »), espace Enedis | 14 chiffres |
| 2. Ton compte Enedis | Lien vers mon-compte-particulier.enedis.fr, ajout du compteur | Case à cocher |
| 3. Ta clé personnelle | Lien vers conso.boris.sh, consentement, copie de la clé | Longueur minimale |
| 4. Ton prix du kWh | Où le lire sur la facture | Nombre entre 0 et 5 € |

À la fin, Cocon teste la clé **avant** de l'enregistrer. Si elle est refusée, un bouton renvoie directement à l'étape de la clé. Une FAQ (« Besoin d'aide ? ») répond aux questions courantes, et le bouton **Mettre à jour ma clé** permet de remplacer une clé expirée sans perdre l'historique.

En pratique :

1. L'utilisateur crée un jeton sur conso.boris.sh (consentement via son espace client Enedis).
2. Il suit le tutoriel et renseigne son **PRM** (14 chiffres), le jeton et le prix du kWh.
3. Cocon vérifie les identifiants **avant** de les enregistrer, puis chiffre le jeton (AES-256-GCM). Le jeton n'est jamais renvoyé au navigateur.
4. Le bouton **Synchroniser** importe jusqu'à 365 jours d'historique, puis seulement les nouveaux jours.
5. Le coût mensuel est estimé : kWh × prix du kWh. L'abonnement reste une dépense récurrente classique.

## Points d'attention

- Conso API est un service communautaire, sans garantie de disponibilité (SLA). Il convient à un usage personnel ou familial. Pour un service commercial, il faut passer par Data Connect.
- Les données de consommation sont des données personnelles (RGPD) : consentement explicite, suppression complète à la déconnexion.
- Synchronisation automatique : une tâche planifiée (cron) pourrait appeler `EnergyService.sync` chaque nuit, ce qui n'est pas encore activé.
