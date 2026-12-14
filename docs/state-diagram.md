# Diagramme d'états — ChangeRequest

## États

| État | Description |
|---|---|
| `PENDING` | Demande soumise, en attente de décision |
| `APPROVED` | Toutes les approbations requises ont été reçues |
| `REJECTED` | Un valideur habilité a refusé la demande |
| `CANCELLED` | Le demandeur a annulé avant toute décision |

## Transitions autorisées

```
              ┌─────────────────────────────────────────┐
              │                                         │
              ▼                                         │
          [PENDING] ──── approuver (conditions OK) ──▶ [APPROVED]
              │
              ├──── refuser (valideur habilité) ──────▶ [REJECTED]
              │
              └──── annuler (demandeur lui-même) ──────▶ [CANCELLED]
```

### Détail des gardes sur chaque transition

**PENDING → APPROVED**
- L'acteur n'est pas le demandeur de la demande (R3)
- L'acteur a le rôle APPROVER ou MANAGER (R5)
- La justification est renseignée (R4)
- L'acteur n'a pas déjà approuvé cette demande (R6)
- Le quota d'approbations pour ce niveau de risque est atteint après cet ajout (R7)

**PENDING → REJECTED**
- L'acteur n'est pas le demandeur de la demande (R3)
- L'acteur a le rôle APPROVER ou MANAGER (R5)
- Pour une demande `HIGH` : seul un MANAGER peut refuser (R5)
- La justification est renseignée (R4)

**PENDING → CANCELLED**
- L'acteur est le demandeur de cette demande
- Aucune décision définitive n'a encore été émise

**Toutes transitions bloquées si statut ≠ PENDING (R8)**

## Transitions interdites (raccourcis bloqués)

| Tentative | Raison du blocage |
|---|---|
| APPROVED → REJECTED | Demande close (R8) |
| REJECTED → APPROVED | Demande close (R8) |
| APPROVED → APPROVED | Demande close (R8) |
| PENDING → APPROVED par le demandeur | Auto-validation (R3) |
| PENDING → APPROVED par un READER | Rôle insuffisant (R5) |
| PENDING → APPROVED sans justification | Justification manquante (R4) |
| PENDING → APPROVED (même personne deux fois) | Décision dupliquée (R6) |

## Logique d'approbation par niveau de risque

```
LOW  : 1 approbation  de APPROVER ou MANAGER          → APPROVED
MEDIUM: 1 approbation  de MANAGER uniquement            → APPROVED
HIGH  : 1 approbation  de APPROVER
      + 1 approbation  de MANAGER (personne différente) → APPROVED
```

Pour HIGH, les deux approbations peuvent arriver dans n'importe quel ordre. La demande reste `PENDING` jusqu'à ce que les deux conditions soient remplies simultanément.
