# Modèle de données — ReleaseGate

## Modèle relationnel minimal

```
┌─────────────────────────────┐
│           users             │
├─────────────────────────────┤
│ id          UUID  PK        │
│ name        VARCHAR(100)    │
│ role        ENUM(REQUESTER, │
│             APPROVER,       │
│             MANAGER,READER) │
│ created_at  TIMESTAMP       │
└──────────────┬──────────────┘
               │ 1
               │ creates
               │ N
┌──────────────▼──────────────┐       ┌─────────────────────────────┐
│       change_requests       │  1    │          decisions           │
├─────────────────────────────┤  ──── ├─────────────────────────────┤
│ id           UUID  PK       │  N    │ id              UUID  PK     │
│ title        VARCHAR(255)   │       │ change_request_id UUID  FK   │
│ description  TEXT           │       │ decider_id        UUID  FK   │
│ risk_level   ENUM(LOW,      │       │ type             ENUM(       │
│              MEDIUM,HIGH)   │       │                  APPROVAL,   │
│ status       ENUM(PENDING,  │       │                  REJECTION)  │
│              APPROVED,      │       │ justification    TEXT        │
│              REJECTED,      │       │ created_at       TIMESTAMP   │
│              CANCELLED)     │       └─────────────────────────────┘
│ requester_id UUID  FK       │
│ created_at   TIMESTAMP      │       ┌─────────────────────────────┐
│ updated_at   TIMESTAMP      │  1    │         audit_entries        │
└─────────────────────────────┘  ──── ├─────────────────────────────┤
                                  N   │ id              UUID  PK     │
                                      │ change_request_id UUID  FK   │
                                      │ actor_id         UUID  FK    │
                                      │ action           VARCHAR(50) │
                                      │ from_status      VARCHAR(20) │
                                      │ to_status        VARCHAR(20) │
                                      │ metadata         JSONB       │
                                      │ occurred_at      TIMESTAMP   │
                                      └─────────────────────────────┘
```

### Contraintes importantes

- `decisions` : UNIQUE sur `(change_request_id, decider_id)` — un valideur ne vote qu'une fois par demande (R6)
- `change_requests.status` : mis à jour atomiquement avec l'insertion de la décision dans la même transaction
- `audit_entries` : insertion uniquement (jamais UPDATE ni DELETE) — l'historique est immuable

---

## Comparaison de deux approches de persistance

### Option A — TypeORM avec SQLite (retenu pour le développement)

**Principe :** ORM avec mapping objet-relationnel. Les entités TypeScript sont des classes annotées ; TypeORM génère le SQL et gère les migrations.

**Avantages :**
- Zero configuration : SQLite est un fichier, pas de serveur à lancer
- Intégration native avec NestJS (`@nestjs/typeorm`)
- Migrations versionnées avec `typeorm migration:generate`
- Idéal pour le développement et les tests (base en mémoire possible)

**Limites :**
- SQLite ne supporte pas les verrous `SELECT FOR UPDATE` ni le type `JSONB` natif → migration vers PostgreSQL requise avant production
- Les relations N+1 sont faciles à introduire par inadvertance avec le lazy loading

**Passage à PostgreSQL :** uniquement changer `type: 'sqlite'` → `type: 'postgres'` dans la config + ajuster le type de colonne `metadata` vers `jsonb`. Le reste du code est identique.

---

### Option B — Kysely (query builder typé) avec better-sqlite3

**Principe :** pas d'ORM. On écrit du SQL explicite mais entièrement typé grâce à l'inférence de schéma de Kysely.

**Avantages :**
- Contrôle total du SQL — pas de requête surprise générée
- Le type de retour de chaque requête est inféré statiquement : une colonne renommée en base casse la compilation
- Mieux adapté aux règles de concurrence complexes (on voit exactement quel verrou est posé)
- Plus léger à l'exécution

**Limites :**
- Plus verbeux pour les opérations courantes (pas d'`entity.save()`)
- Migrations à gérer manuellement (ou avec un outil séparé comme `umzug`)
- Courbe d'apprentissage plus raide pour quelqu'un venant d'un ORM

---

### Choix retenu : Option A (TypeORM + SQLite → PostgreSQL)

**Raison :** la priorité de la semaine 1 est de poser les règles de domaine et les tests, pas de maîtriser la concurrence SQL. TypeORM permet de démarrer vite avec un code de domaine propre. Le passage à PostgreSQL (semaine 5, concurrence) ne demande qu'un changement de configuration, ce qui rend la migration progressive et sans réécriture.

L'option B sera étudiée en semaine 5 pour évaluer si un query builder offre un meilleur contrôle pour les verrous optimistes.
