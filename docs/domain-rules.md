# Règles de domaine — ReleaseGate

## Rôles

| Rôle | Identifiant | Droits |
|---|---|---|
| Demandeur | `REQUESTER` | Créer et annuler ses propres demandes |
| Valideur | `APPROVER` | Approuver ou refuser les demandes LOW et MEDIUM |
| Responsable | `MANAGER` | Approuver ou refuser toute demande, tous niveaux |
| Lecteur | `READER` | Consulter les demandes et l'historique, aucune action |

## Niveaux de risque

| Niveau | Identifiant | Approbations requises |
|---|---|---|
| Faible | `LOW` | 1 approbation (APPROVER ou MANAGER) |
| Moyen | `MEDIUM` | 1 approbation d'un MANAGER |
| Élevé | `HIGH` | 2 approbations distinctes : 1 APPROVER + 1 MANAGER |

## 8 règles métier

### R1 — Création réservée au demandeur
Seul un utilisateur avec le rôle `REQUESTER` peut soumettre une demande de changement.  
*Raison : traçabilité — on doit toujours savoir qui est à l'origine d'un changement.*

### R2 — Champs obligatoires à la soumission
Une demande doit comporter un titre, une description et un niveau de risque (`LOW`, `MEDIUM`, `HIGH`).  
*Raison : sans ces informations, les valideurs ne peuvent pas évaluer l'impact.*

### R3 — Interdiction d'auto-validation
Le demandeur d'une demande ne peut pas l'approuver ni la refuser, même s'il possède un rôle de validation.  
*Raison : séparation des pouvoirs — la personne qui bénéficie du changement ne peut pas décider seule de son autorisation.*

### R4 — Justification obligatoire pour toute décision
Toute approbation ou tout refus doit être accompagné(e) d'une justification non vide.  
*Raison : l'audit doit permettre d'expliquer après coup pourquoi une décision a été prise.*

### R5 — Seul un valideur habilité peut approuver ou refuser
Un utilisateur avec le rôle `READER` ou `REQUESTER` ne peut pas émettre de décision.  
Un `APPROVER` ne peut pas décider sur les demandes `HIGH` (réservé aux MANAGER).  
*Raison : les niveaux de risque élevés nécessitent une responsabilité formelle.*

### R6 — Une même personne ne peut pas approuver deux fois
Une décision d'une même personne n'est comptée qu'une fois par demande.  
*Raison : deux clics du même valideur ne constituent pas deux approbations distinctes.*

### R7 — La transition vers APPROVED n'est possible que si toutes les conditions sont réunies
Le statut passe à `APPROVED` uniquement quand le nombre et le type d'approbations requis sont atteints.  
Un refus (`REJECTED`) est immédiat et clôt la demande dès qu'un valideur habilité le prononce.  
*Raison : une approbation partielle ne suffit pas à autoriser un déploiement.*

### R8 — Une demande close est immuable
Une demande au statut `APPROVED`, `REJECTED` ou `CANCELLED` ne peut plus recevoir de décisions.  
*Raison : l'historique doit être opposable — on ne revient pas sur une décision enregistrée.*

## Pourquoi une approbation ne peut pas être un simple booléen

Un booléen `approved: true/false` modélise un état binaire ponctuel. Il ne capte pas :

- **Qui** a approuvé (nécessaire pour vérifier les habilitations et l'interdiction d'auto-validation)
- **Quand** la décision a été prise (nécessaire pour l'audit et les délais)
- **Pourquoi** (justification obligatoire)
- **Combien** d'approbateurs distincts ont validé (règle R7 sur HIGH nécessite deux personnes différentes)
- **L'historique** des décisions intermédiaires (un refus puis un re-soumission ne doit pas effacer le refus)

Une approbation est un **événement** avec un acteur, une date, une justification et un contexte — pas un attribut de la demande.
