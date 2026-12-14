import { ChangeRequestStatus, DecisionType, DomainError, RiskLevel, UserRole } from './types.js';
import { Decision } from './decision.entity.js';

export interface Actor {
  id: string;
  role: UserRole;
}

export class ChangeRequestDomainService {
  validateCreation(actor: Actor): void {
    if (actor.role !== UserRole.REQUESTER) {
      throw new DomainError(
        'INSUFFICIENT_ROLE',
        `Le role ${actor.role} ne peut pas creer une demande. Seul REQUESTER le peut.`,
      );
    }
  }

  validateCancellation(actor: Actor, requesterId: string, currentStatus: ChangeRequestStatus): void {
    if (currentStatus !== ChangeRequestStatus.PENDING) {
      throw new DomainError(
        'REQUEST_ALREADY_CLOSED',
        `La demande est au statut ${currentStatus} et ne peut plus etre annulee`,
      );
    }
    if (actor.id !== requesterId) {
      throw new DomainError(
        'CANCELLATION_FORBIDDEN',
        'Seul le demandeur peut annuler sa propre demande',
      );
    }
  }

  validateDecision(
    actor: Actor,
    requesterId: string,
    currentStatus: ChangeRequestStatus,
    existingDecisions: Decision[],
    decisionType: DecisionType,
    justification: string,
    riskLevel: RiskLevel,
  ): void {
    if (currentStatus !== ChangeRequestStatus.PENDING) {
      throw new DomainError(
        'REQUEST_ALREADY_CLOSED',
        `La demande est au statut ${currentStatus} et ne peut plus recevoir de decisions`,
      );
    }
    if (actor.id === requesterId) {
      throw new DomainError(
        'SELF_APPROVAL_FORBIDDEN',
        'Le demandeur ne peut pas approuver sa propre demande',
      );
    }
    if (actor.role === UserRole.READER || actor.role === UserRole.REQUESTER) {
      throw new DomainError(
        'INSUFFICIENT_ROLE',
        `Le role ${actor.role} ne peut pas emettre de decision`,
      );
    }
    if (riskLevel === RiskLevel.HIGH && actor.role === UserRole.APPROVER && decisionType === DecisionType.REJECTION) {
      throw new DomainError(
        'INSUFFICIENT_ROLE',
        'Seul un MANAGER peut refuser une demande de niveau HIGH',
      );
    }
    if (riskLevel === RiskLevel.MEDIUM && actor.role === UserRole.APPROVER) {
      throw new DomainError(
        'INSUFFICIENT_ROLE',
        "Les demandes MEDIUM necessitent l'approbation d'un MANAGER",
      );
    }
    if (!justification || justification.trim().length === 0) {
      throw new DomainError(
        'MISSING_JUSTIFICATION',
        'Une justification est obligatoire pour toute decision',
      );
    }
    const alreadyDecided = existingDecisions.some((d) => d.deciderId === actor.id);
    if (alreadyDecided) {
      throw new DomainError(
        'DUPLICATE_DECISION',
        'Cet utilisateur a deja emis une decision sur cette demande',
      );
    }
  }

  computeNewStatus(
    decisionType: DecisionType,
    riskLevel: RiskLevel,
    existingDecisions: Decision[],
    newDecision: { deciderId: string; type: DecisionType; deciderRole: UserRole },
  ): ChangeRequestStatus {
    if (decisionType === DecisionType.REJECTION) {
      return ChangeRequestStatus.REJECTED;
    }

    const allApprovals: Array<{ deciderRole: UserRole }> = [
      ...existingDecisions
        .filter((d) => d.type === DecisionType.APPROVAL)
        .map((d) => ({ deciderRole: d.deciderRole })),
      newDecision,
    ];

    if (riskLevel === RiskLevel.LOW) {
      return ChangeRequestStatus.APPROVED;
    }
    if (riskLevel === RiskLevel.MEDIUM) {
      const hasManager = allApprovals.some((a) => a.deciderRole === UserRole.MANAGER);
      return hasManager ? ChangeRequestStatus.APPROVED : ChangeRequestStatus.PENDING;
    }
    if (riskLevel === RiskLevel.HIGH) {
      const hasApprover = allApprovals.some((a) => a.deciderRole === UserRole.APPROVER);
      const hasManager = allApprovals.some((a) => a.deciderRole === UserRole.MANAGER);
      return hasApprover && hasManager ? ChangeRequestStatus.APPROVED : ChangeRequestStatus.PENDING;
    }

    return ChangeRequestStatus.PENDING;
  }
}
