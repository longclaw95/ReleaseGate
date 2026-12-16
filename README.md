# ReleaseGate

Application de gestion des demandes de changement avant mise en production.

**Stack :** NestJS 12 · TypeScript · TypeORM · SQLite (dev) · Vitest · Next.js 15

---

## Installation

```bash
# Backend
cd backend && npm install

# Frontend
cd frontend && npm install
# Copier le fichier d'env :
cp .env.local.example .env.local
```

## Lancer l'application

Dans deux terminaux séparés :

```bash
# Terminal 1 — Backend (port 3000)
cd backend && npm run start:dev

# Terminal 2 — Frontend (port 3001)
cd frontend && npm run dev
```

Ou depuis la racine :

```bash
npm run dev:backend   # Terminal 1
npm run dev:frontend  # Terminal 2
```

> **Note** : `better-sqlite3` utilise un binaire natif. Si le serveur ne démarre pas avec une erreur de segmentation, installer les outils de build puis recompiler :
> ```bash
> sudo apt-get install build-essential
> cd backend && npm rebuild better-sqlite3
> ```

## Lancer les tests

```bash
cd backend && npm test
```

**Résultat attendu :** 39 tests passent (27 domaine + 12 service), 0 erreur.

---

## Authentification (démo)

L'API utilise des headers simples pour simuler l'identité. En production, ces valeurs viendraient d'un JWT validé.

| Header | Valeur attendue |
|---|---|
| `X-User-Id` | Identifiant libre (`alice`, `bob`…) |
| `X-User-Role` | `REQUESTER` · `APPROVER` · `MANAGER` · `READER` |

---

## Routes disponibles

| Méthode | Route | Description |
|---|---|---|
| `POST` | `/change-requests` | Créer une demande (rôle REQUESTER requis) |
| `POST` | `/change-requests/:id/decisions` | Approuver ou refuser |
| `DELETE` | `/change-requests/:id` | Annuler (demandeur uniquement) |
| `GET` | `/change-requests` | Lister (optionnel : `?status=PENDING`) |
| `GET` | `/change-requests/:id` | Consulter une demande |
| `GET` | `/change-requests/:id/history` | Journal d'audit |

---

## Vérification manuelle (curl)

### Flux nominal LOW — créer puis approuver

```bash
# 1. Créer
CR=$(curl -s -X POST http://localhost:3000/change-requests \
  -H "Content-Type: application/json" \
  -H "X-User-Id: alice" -H "X-User-Role: REQUESTER" \
  -d '{"title":"Config timeout","description":"Passer le timeout à 30s","riskLevel":"LOW"}')
echo $CR | jq .status   # → "PENDING"
ID=$(echo $CR | jq -r .id)

# 2. Approuver
curl -s -X POST http://localhost:3000/change-requests/$ID/decisions \
  -H "Content-Type: application/json" \
  -H "X-User-Id: bob" -H "X-User-Role: APPROVER" \
  -d '{"type":"APPROVAL","justification":"Changement mineur, aucun risque"}' | jq .status
# → "APPROVED"

# 3. Historique
curl -s http://localhost:3000/change-requests/$ID/history | jq '[.[].action]'
# → ["CREATED", "DECISION_APPROVED"]
```

### Flux HIGH — deux approbateurs requis

```bash
CR=$(curl -s -X POST http://localhost:3000/change-requests \
  -H "Content-Type: application/json" \
  -H "X-User-Id: alice" -H "X-User-Role: REQUESTER" \
  -d '{"title":"Migration schema","description":"Ajout colonne nullable","riskLevel":"HIGH"}')
ID=$(echo $CR | jq -r .id)

# APPROVER valide en premier
curl -s -X POST http://localhost:3000/change-requests/$ID/decisions \
  -H "Content-Type: application/json" \
  -H "X-User-Id: bob" -H "X-User-Role: APPROVER" \
  -d '{"type":"APPROVAL","justification":"OK côté technique"}' | jq .status
# → "PENDING"  (manque encore le MANAGER)

# MANAGER valide → APPROVED
curl -s -X POST http://localhost:3000/change-requests/$ID/decisions \
  -H "Content-Type: application/json" \
  -H "X-User-Id: carol" -H "X-User-Role: MANAGER" \
  -d '{"type":"APPROVAL","justification":"Validé niveau responsable"}' | jq .status
# → "APPROVED"
```

### Erreurs métier

```bash
# Auto-validation → 403
curl -s -X POST http://localhost:3000/change-requests/$ID/decisions \
  -H "X-User-Id: alice" -H "X-User-Role: APPROVER" \
  -H "Content-Type: application/json" \
  -d '{"type":"APPROVAL","justification":"Je me valide"}' | jq .error
# → "SELF_APPROVAL_FORBIDDEN"

# Rôle insuffisant → 403
curl -s -X POST http://localhost:3000/change-requests/$ID/decisions \
  -H "X-User-Id: dave" -H "X-User-Role: READER" \
  -H "Content-Type: application/json" \
  -d '{"type":"APPROVAL","justification":"OK"}' | jq .error
# → "INSUFFICIENT_ROLE"

# Décision sur demande close → 409
curl -s -X POST http://localhost:3000/change-requests/$ID/decisions \
  -H "X-User-Id: eve" -H "X-User-Role: MANAGER" \
  -H "Content-Type: application/json" \
  -d '{"type":"APPROVAL","justification":"Trop tard"}' | jq .error
# → "REQUEST_ALREADY_CLOSED"
```

---

## Structure du projet

```
ReleaseGate/
├── backend/
│   └── src/
│       ├── domain/change-request/
│       │   ├── types.ts                              Enums + DomainError
│       │   ├── change-request.entity.ts              Entité TypeORM
│       │   ├── decision.entity.ts
│       │   ├── audit-entry.entity.ts
│       │   ├── change-request.domain.service.ts      Règles métier pures
│       │   └── change-request.domain.service.spec.ts 27 tests unitaires
│       └── change-requests/
│           ├── change-requests.module.ts
│           ├── change-requests.controller.ts         Routes HTTP
│           ├── change-requests.service.ts            Orchestration domaine + DB
│           ├── change-requests.service.spec.ts       12 tests service (mocks)
│           └── dto/
├── frontend/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx                                  Accueil
│   │   └── requests/
│   │       ├── page.tsx                              Recherche par ID
│   │       ├── new/page.tsx                          Formulaire soumettre
│   │       └── [id]/page.tsx                         Détail + décision + audit
│   └── lib/api.ts                                    Client HTTP typé
└── docs/
    ├── project-brief.md
    └── weekly-plan.md
```

## Limites connues (semaine 2)

- **Authentification** : identité passée en header, sans vérification cryptographique. À remplacer par JWT (semaine 4).
- **Pas d'entité User** : les utilisateurs sont identifiés par leur `id` passé en header.
- **Concurrence** : pas de verrou sur `change_requests` — deux décisions simultanées peuvent entrer en conflit (semaine 5).
- **better-sqlite3** : binaire natif à recompiler selon l'environnement (voir note ci-dessus).
