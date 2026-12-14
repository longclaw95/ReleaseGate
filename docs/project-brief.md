# Project Brief — ReleaseGate

## Contexte

Les équipes techniques déploient régulièrement des changements en production sans processus de validation formalisé. ReleaseGate est une application qui encadre ces demandes : un changement ne peut pas être déployé sans avoir reçu les approbations requises selon son niveau de risque.

## Problème à résoudre

- Pas de traçabilité sur qui a autorisé quoi et pourquoi
- Pas de règle claire sur combien de personnes doivent valider selon l'impact du changement
- Risque qu'une même personne demande et approuve son propre changement
- Impossible de retrouver l'historique d'une décision après coup

## Acteurs

| Acteur | Rôle dans le système |
|---|---|
| Demandeur | Soumet une demande de changement |
| Valideur | Approuve ou refuse les demandes LOW et MEDIUM |
| Responsable | Approuve ou refuse toutes les demandes, tous niveaux |
| Lecteur | Consulte les demandes et l'historique sans pouvoir décider |

## Cas d'usage prioritaires

1. Un demandeur soumet une demande avec titre, description et niveau de risque
2. Un valideur approuve ou refuse avec justification obligatoire
3. Le demandeur consulte l'état de sa demande et l'historique des décisions
4. Le système bloque toute tentative de contournement des règles

## Règles métier non négociables

- Pas d'auto-validation : le demandeur ne peut pas approuver sa propre demande
- Justification obligatoire sur chaque décision
- Niveau HIGH : deux approbateurs distincts requis (un valideur + un responsable)
- Une demande close (approuvée, refusée ou annulée) est immuable
- Toutes les règles sont vérifiées côté API, pas seulement en UI

## Choix techniques

### NestJS + TypeScript
Framework backend structuré, adapté à la modélisation de règles de domaine. L'injection de dépendances facilite l'écriture de tests unitaires sans base de données réelle.

### TypeORM + SQLite (dev) / PostgreSQL (prod)
SQLite permet de démarrer sans infrastructure. La migration vers PostgreSQL ne nécessite qu'un changement de configuration, le reste du code est identique.

### Vitest
Remplace Jest dans NestJS 12 (projet ESM). Syntaxe identique, plus rapide à l'exécution.

### React / Next.js (frontend minimal)
Deux écrans uniquement : soumettre une demande, consulter son état et son historique. Le dashboard n'est pas l'objectif.

## Ce qui est dans le scope

- API de gestion des demandes (créer, décider, annuler, consulter)
- Règles de validation et d'autorisation côté serveur
- Journal d'audit de chaque transition
- Deux écrans React fonctionnels

## Ce qui est hors scope

- Authentification réelle (JWT, OAuth) — simulée par headers en dev
- Notifications (email, Slack)
- Dashboard de pilotage
- Déploiement en production
- Données réelles
