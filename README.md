# SOI Trésor Madagascar — Gestion du matériel DCP

Application de gestion du parc informatique du Service de l’Organisation de l’Informatique (SOI), Direction de la Comptabilité Publique du Trésor de Madagascar.

## Démarrage rapide

1. Installer PostgreSQL et créer une base `soi_tresor_madagascar`.
2. Exécuter `server/database/schema.sql` dans cette base.
3. Copier `server/.env.example` vers `server/.env` et adapter les accès.
4. Installer les dépendances : `npm install`, puis `npm run install:all`.
5. Lancer l’application : `npm run dev`.

Interface : http://localhost:5173 — API : http://localhost:4000/api

Sans connexion PostgreSQL, l’API bascule automatiquement sur des données de démonstration en mémoire.

> Après une mise à jour de l’application, vous pouvez réexécuter `server/database/schema.sql` : les commandes `IF NOT EXISTS` et `ON CONFLICT` évitent de supprimer les données existantes.

## Modules disponibles

- Tableau de bord et inventaire avec recherche, ajout, modification et suppression
- Affectations des matériels aux agents, historique et restitution
- Maintenances préventives/correctives, coûts et clôture des interventions
- Employés du SOI, postes, contacts, rôles et permissions
- Authentification administrateur/employé et contrôle des accès côté API
- Demandes de matériel et de maintenance avec notifications administrateur
- Archives administrateur des demandes traitées et maintenances terminées, avec fiches PDF A4 prêtes à imprimer et à signer par la Direction
- Rapports par statut et catégorie, impression et export CSV
- Paramètres persistants de l’organisation et des règles de gestion

## Organisation

- `client/src/components` : composants visuels réutilisables
- `client/src/pages` : écrans métier
- `client/src/services` : appels vers l’API
- `server/src/routes` : routes HTTP
- `server/src/services` : règles métier et accès aux données
- `server/database` : schéma PostgreSQL

## Comptes initiaux

- Administrateur : `admin` / `Admin@123`
- Employé : identifiant égal à son matricule en minuscules, mot de passe initial `Bienvenue123!`

Les employés sont limités au portail de demandes. L’administrateur dispose de l’ensemble des modules et reçoit une notification à chaque nouvelle demande.

Un employé du SOI crée son profil uniquement depuis l’écran de connexion. Le compte reste inutilisable jusqu’à son approbation par l’administrateur dans le module `Demandes`. Cette approbation crée à la fois le compte et la fiche employé ; l’administrateur n’ajoute donc pas manuellement les employés.
