# Plan hebdomadaire — ReleaseGate

## Semaine 01 — 7 au 11 décembre 2026
**Objectif : poser les règles avant d'écrire du code**

- Lire la documentation NestJS (fondamentaux, modules, testing)
- Prise en main de TypeORM et Vitest (ESM)
- Rédiger les 8 règles métier en langage naturel
- Modéliser les états et transitions (diagramme)
- Tracer les scénarios nominaux et refusés
- Comparer deux approches de persistance (TypeORM vs Kysely)
- Scaffolder le projet NestJS et implémenter le domaine pur
- Écrire les tests de règles métier

**Livrable :** documentation métier, API initiale, 27 tests de domaine

---

## Semaine 02 — 14 au 18 décembre 2026
**Objectif : première tranche verticale utilisable**

- Tests d'intégration avec vraie base SQLite
- Script de seed avec utilisateurs fictifs (Alice, Bob, Carol, Dave)
- Scaffold Next.js (frontend)
- Écran 1 : formulaire de soumission d'une demande
- Écran 2 : détail de la demande + historique + bouton décider
- Connexion frontend/API

**Livrable :** v0.1 — parcours complet demander > décider > consulter

---

## Semaine 03 — 21 au 23 décembre 2026
**Objectif : stabiliser avant les congés**

- Rejouer les scénarios de bout en bout avec deux profils fictifs
- Corriger les anomalies bloquantes
- Mettre à jour le README et la documentation
- Identifier les règles encore incomplètes
- Préparer les priorités de janvier

**Livrable :** version stabilisée, note de reprise

---

## Semaine 04 — 4 au 8 janvier 2027
**Objectif : contrôle d'accès contextuel**

- Définir la matrice rôle x action x contexte
- Implémenter les contrôles côté API (au-delà des rôles simples)
- Tester les accès interdits (manipulation d'identifiant, autre équipe)
- Mettre à jour l'interface en conséquence

**Livrable :** matrice d'accès, preuve des refus HTTP

---

## Semaine 05 — 11 au 15 janvier 2027
**Objectif : concurrence et cohérence**

- Définir la politique métier sur les décisions simultanées
- Implémenter un verrou optimiste ou une transaction appropriée
- Écrire un test de concurrence reproductible
- Vérifier que le journal d'audit correspond à l'état réel

**Livrable :** v0.2 — protection contre les décisions contradictoires

---

## Semaine 06 — 18 au 22 janvier 2027
**Objectif : évolution du processus sans casser l'existant**

- Formuler deux solutions pour un circuit accéléré (urgences)
- Choisir la moins risquée et l'implémenter
- Gérer l'évolution du schéma sans perdre l'historique
- Rejouer les anciens scénarios (non régression)

**Livrable :** note d'option client, changement intégré, tests régressifs

---

## Semaine 07 — 25 au 29 janvier 2027
**Objectif : livrer quelque chose de défendable**

- Finaliser l'installation et les données de démonstration
- Rédiger le guide d'exploitation (config, limites, diagnostic)
- Produire une note architecture : monolithe modulaire vs distribué
- Préparer une démonstration de 5 à 7 minutes

**Livrable :** version finale, guide de reprise, recommandation architecture
