# Bilan S02 — 18 décembre 2026

## Objectif initial

> v0.1 : request → approve/reject → history ; invariants domaine dans les services ; 2 écrans React.

## Ce qui est livré

### Backend

| Élément | Statut |
|---|---|
| Flux complet : créer → décider → annuler → historique | ✓ |
| Toutes les règles métier (R1–R8) vérifiées côté serveur | ✓ |
| Mapping DomainError → HTTP 400/403/409/404 | ✓ |
| Filtre `GET /change-requests?status=` | ✓ |
| Tri par date desc sur `findAll` | ✓ |
| Codes HTTP explicites sur toutes les routes | ✓ |
| **47 tests** (27 domaine + 20 service, tous verts) | ✓ |

### Frontend

| Élément | Statut |
|---|---|
| Écran 1 : formulaire soumettre une demande | ✓ |
| Écran 2 : détail, décisions, zone d'action, historique | ✓ |
| Client API TypeScript typé (`lib/api.ts`) | ✓ |
| Variables d'environnement documentées | ✓ |

### Infrastructure

| Élément | Statut |
|---|---|
| Husky pre-commit (tests) + pre-push (build) | ✓ |
| README complet avec exemples curl | ✓ |
| `.gitignore` complet (backend + frontend) | ✓ |

## Limite connue non résolue

**`better-sqlite3` binaire natif** : le binaire précompilé segfaulte sur l'environnement actuel (kernel 7.0.0, Node 22.12.0). L'application ne peut pas démarrer sans recompilation.

Résolution : `sudo apt-get install build-essential && cd backend && npm rebuild better-sqlite3`.

Cette limite ne bloque pas la logique domaine ni les tests (qui ne touchent pas la DB).

---

## Priorités S03 — 23 décembre 2026

> Objectif S03 : tranche stabilisée, README, note de reprise, priorités janvier.

### À finaliser avant les vacances (23 déc)

1. **Fixer better-sqlite3** (ou migrer vers `sql.js`) pour que l'app tourne vraiment
2. **Tests e2e** du flux complet en base réelle (remplacer le placeholder dans `test/app.e2e-spec.ts`)
3. **Note de reprise** (`docs/reprise-janvier.md`) : état du projet, questions ouvertes, ordre d'attaque pour S04

### Semaines de janvier

| Semaine | Thème |
|---|---|
| S04 (8 jan) | Matrice rôle × action × contexte — vrai système d'autorisation |
| S05 (15 jan) | Concurrence : verrous optimiste/pessimiste, cohérence audit |
| S06 (22 jan) | Circuit fast-track urgences, évolution de schéma, tests de non-régression |
| S07 (29 jan) | Version finale, guide d'exploitation, note d'architecture, démo |

### Questions ouvertes pour S04

- Où stocker la matrice rôle/action : en base, en config, dans le code ?
- Faut-il une entité `User` persistée pour S04, ou les headers suffisent encore ?
- Quel mécanisme de locking pour S05 : TypeORM `@VersionColumn` (optimiste) ou `SELECT FOR UPDATE` (pessimiste) ?
