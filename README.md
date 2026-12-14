# ReleaseGate

Application de gestion des demandes de changement avant mise en production.

**Stack :** NestJS 12 · TypeScript · TypeORM · SQLite (dev) · Vitest

---

## Installation

```bash
cd backend
npm install --legacy-peer-deps
```

## Lancer le serveur

```bash
cd backend
npm run start:dev   # hot-reload, port 3000
# ou
npm run build && npm run start:prod
```

La base SQLite est créée automatiquement dans `backend/releasegate.db` au premier démarrage (`synchronize: true` en dev).

## Lancer les tests

```bash
cd backend
npm test
```

**Résultat attendu :** 23 tests passent, 0 erreur.

---

## Authentification (démo)

L'API utilise des headers simples pour simuler l'identité de l'utilisateur. En production, ces valeurs viendraient d'un JWT validé.

| Header | Valeur attendue |
|---|---|
| `X-User-Id` | Identifiant libre (ex. `alice`) |
| `X-User-Role` | `REQUESTER` · `APPROVER` · `MANAGER` · `READER` |

---

## Routes disponibles

| Méthode | Route | Description |
|---|---|---|
| `POST` | `/change-requests` | Créer une demande (rôle REQUESTER requis) |
| `POST` | `/change-requests/:id/decisions` | Approuver ou refuser une demande |
| `GET` | `/change-requests` | Lister toutes les demandes |
| `GET` | `/change-requests/:id` | Consulter une demande |
| `GET` | `/change-requests/:id/history` | Consulter l'historique d'audit |

---

## Vérification des scénarios

### SN-01 — Demande LOW approuvée

```bash
# 1. Alice crée une demande
curl -s -X POST http://localhost:3000/change-requests \
  -H "Content-Type: application/json" \
  -H "X-User-Id: alice" \
  -H "X-User-Role: REQUESTER" \
  -d '{"title":"Mise a jour libelle","description":"Correction orthographe bouton valider","riskLevel":"LOW"}' | jq .

# Copier l'id retourné, ex: "cr-id"

# 2. Bob approuve
curl -s -X POST http://localhost:3000/change-requests/<cr-id>/decisions \
  -H "Content-Type: application/json" \
  -H "X-User-Id: bob" \
  -H "X-User-Role: APPROVER" \
  -d '{"type":"APPROVAL","justification":"Changement mineur, aucun impact fonctionnel"}' | jq .status
# → "APPROVED"
```

### SR-01 — Auto-validation bloquée (R3)

```bash
# Alice tente d'approuver sa propre demande
curl -s -X POST http://localhost:3000/change-requests/<cr-id>/decisions \
  -H "Content-Type: application/json" \
  -H "X-User-Id: alice" \
  -H "X-User-Role: APPROVER" \
  -d '{"type":"APPROVAL","justification":"Je valide moi-meme"}' | jq .
# → HTTP 403, error: "SELF_APPROVAL_FORBIDDEN"
```

### SR-03 — Rôle insuffisant (R5)

```bash
# Dave (READER) tente de refuser
curl -s -X POST http://localhost:3000/change-requests/<cr-id>/decisions \
  -H "Content-Type: application/json" \
  -H "X-User-Id: dave" \
  -H "X-User-Role: READER" \
  -d '{"type":"REJECTION","justification":"Je refuse"}' | jq .
# → HTTP 403, error: "INSUFFICIENT_ROLE"
```

### SR-04 — Décision sur demande close (R8)

```bash
# 1. Bob refuse la demande
curl -s -X POST http://localhost:3000/change-requests/<cr-id>/decisions \
  -H "Content-Type: application/json" \
  -H "X-User-Id: bob" \
  -H "X-User-Role: APPROVER" \
  -d '{"type":"REJECTION","justification":"Risque residuel trop eleve"}' | jq .status
# → "REJECTED"

# 2. Carol tente d'approuver la demande déjà rejetée
curl -s -X POST http://localhost:3000/change-requests/<cr-id>/decisions \
  -H "Content-Type: application/json" \
  -H "X-User-Id: carol" \
  -H "X-User-Role: MANAGER" \
  -d '{"type":"APPROVAL","justification":"Je valide quand meme"}' | jq .
# → HTTP 409, error: "REQUEST_ALREADY_CLOSED"
```

---

## Structure du projet

```
ReleaseGate/
├── docs/
│   ├── domain-rules.md        # 8 règles métier + explication du booléen
│   ├── state-diagram.md       # Diagramme d'états et transitions
│   ├── scenarios.md           # 2 scénarios nominaux + 4 refus documentés
│   └── data-model.md          # Modèle relationnel + comparaison TypeORM vs Kysely
└── backend/
    └── src/
        ├── domain/change-request/
        │   ├── types.ts                           # Enums et DomainError
        │   ├── change-request.entity.ts           # Entité TypeORM
        │   ├── decision.entity.ts                 # Entité TypeORM (avec deciderRole)
        │   ├── audit-entry.entity.ts              # Entité TypeORM (immuable)
        │   ├── change-request.domain.service.ts   # Règles métier pures
        │   └── change-request.domain.service.spec.ts  # 23 tests de domaine
        └── change-requests/
            ├── change-requests.module.ts
            ├── change-requests.controller.ts
            ├── change-requests.service.ts
            └── dto/
                ├── create-change-request.dto.ts
                └── decide-change-request.dto.ts
```

## Limites connues (semaine 1)

- **Authentification** : identité passée en header, sans vérification cryptographique. À remplacer par JWT en semaine 4.
- **Utilisateurs** : pas d'entité `User` persistée — les utilisateurs fictifs sont identifiés par leur `id` passé en header.
- **Concurrence** : pas de verrou sur la table `change_requests` — deux décisions simultanées peuvent entrer en conflit. Traité en semaine 5.
- **Frontend** : pas encore de UI — les parcours se vérifient via curl ou un client REST.
