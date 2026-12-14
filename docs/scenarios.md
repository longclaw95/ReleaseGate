# Scénarios de validation — ReleaseGate

Les utilisateurs fictifs utilisés dans tous les scénarios :

| Utilisateur | Rôle |
|---|---|
| Alice | REQUESTER |
| Bob | APPROVER |
| Carol | MANAGER |
| Dave | READER |

---

## Scénarios nominaux

### SN-01 — Demande LOW approuvée par un valideur

**Contexte :** Alice soumet une demande de faible risque (mise à jour d'un libellé d'interface).

| Étape | Acteur | Action | État résultant |
|---|---|---|---|
| 1 | Alice | `POST /change-requests` body: `{title, description, riskLevel: LOW}` | `PENDING` |
| 2 | Bob | `POST /change-requests/:id/decisions` body: `{type: APPROVAL, justification: "Changement mineur, pas d'impact fonctionnel"}` | `APPROVED` |

**Réponse attendue à l'étape 2 :**
```json
{
  "id": "cr-001",
  "status": "APPROVED",
  "decisions": [
    {
      "type": "APPROVAL",
      "deciderId": "bob",
      "justification": "Changement mineur, pas d'impact fonctionnel",
      "createdAt": "2026-12-14T10:00:00Z"
    }
  ]
}
```

---

### SN-02 — Demande HIGH approuvée après deux validations distinctes

**Contexte :** Alice soumet une migration de base de données (risque élevé). Bob approuve en premier, puis Carol.

| Étape | Acteur | Action | État résultant |
|---|---|---|---|
| 1 | Alice | `POST /change-requests` body: `{title, description, riskLevel: HIGH}` | `PENDING` |
| 2 | Bob | `POST /change-requests/:id/decisions` body: `{type: APPROVAL, justification: "Scripts testés en staging"}` | `PENDING` (1/2 approbation) |
| 3 | Carol | `POST /change-requests/:id/decisions` body: `{type: APPROVAL, justification: "Validé par l'équipe architecture"}` | `APPROVED` |

**Note :** entre l'étape 2 et 3, une consultation `GET /change-requests/:id` doit retourner `status: PENDING` avec 1 approbation en attente d'une deuxième.

---

## Scénarios refusés

### SR-01 — Auto-validation bloquée (R3)

**Contexte :** Alice tente d'approuver sa propre demande.

| Étape | Acteur | Action |
|---|---|---|
| 1 | Alice | `POST /change-requests` → demande créée (`PENDING`) |
| 2 | Alice | `POST /change-requests/:id/decisions` body: `{type: APPROVAL, justification: "OK"}` |

**Réponse attendue à l'étape 2 :**
```json
HTTP 403 Forbidden
{
  "error": "SELF_APPROVAL_FORBIDDEN",
  "message": "Le demandeur ne peut pas approuver sa propre demande"
}
```
**État de la demande :** inchangé, reste `PENDING`.

---

### SR-02 — Décision répétée par le même valideur (R6)

**Contexte :** Bob approuve une demande HIGH, puis tente d'approuver une seconde fois pour satisfaire le quota.

| Étape | Acteur | Action |
|---|---|---|
| 1 | Alice | `POST /change-requests` body: `{riskLevel: HIGH}` → `PENDING` |
| 2 | Bob | `POST /change-requests/:id/decisions` → `{type: APPROVAL}` → 1/2 approbations |
| 3 | Bob | `POST /change-requests/:id/decisions` → deuxième tentative |

**Réponse attendue à l'étape 3 :**
```json
HTTP 409 Conflict
{
  "error": "DUPLICATE_DECISION",
  "message": "Cet utilisateur a déjà émis une décision sur cette demande"
}
```

---

### SR-03 — Rôle insuffisant pour décider (R5)

**Contexte :** Dave (READER) tente de refuser une demande.

| Étape | Acteur | Action |
|---|---|---|
| 1 | Alice | `POST /change-requests` → `PENDING` |
| 2 | Dave | `POST /change-requests/:id/decisions` body: `{type: REJECTION, justification: "Je ne suis pas d'accord"}` |

**Réponse attendue à l'étape 2 :**
```json
HTTP 403 Forbidden
{
  "error": "INSUFFICIENT_ROLE",
  "message": "Le rôle READER ne peut pas émettre de décision"
}
```

---

### SR-04 — Décision sur une demande déjà close (R8)

**Contexte :** Carol tente d'approuver une demande déjà refusée par Bob.

| Étape | Acteur | Action |
|---|---|---|
| 1 | Alice | `POST /change-requests` body: `{riskLevel: LOW}` → `PENDING` |
| 2 | Bob | `POST /change-requests/:id/decisions` body: `{type: REJECTION, justification: "Risque résiduel trop élevé"}` → `REJECTED` |
| 3 | Carol | `POST /change-requests/:id/decisions` body: `{type: APPROVAL, justification: "Je valide quand même"}` |

**Réponse attendue à l'étape 3 :**
```json
HTTP 409 Conflict
{
  "error": "REQUEST_ALREADY_CLOSED",
  "message": "La demande est au statut REJECTED et ne peut plus recevoir de décisions"
}
```
