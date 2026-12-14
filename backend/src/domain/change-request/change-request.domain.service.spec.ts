import { describe, it, expect, beforeEach } from 'vitest';
import { ChangeRequestDomainService } from './change-request.domain.service.js';
import { ChangeRequestStatus, DecisionType, DomainError, RiskLevel, UserRole } from './types.js';
import { Decision } from './decision.entity.js';

function makeDecision(overrides: Partial<Decision> = {}): Decision {
  return {
    id: 'decision-1',
    changeRequestId: 'cr-1',
    deciderId: 'user-other',
    deciderRole: UserRole.APPROVER,
    type: DecisionType.APPROVAL,
    justification: 'OK',
    createdAt: new Date(),
    changeRequest: null as any,
    ...overrides,
  };
}

describe('ChangeRequestDomainService', () => {
  let svc: ChangeRequestDomainService;

  beforeEach(() => {
    svc = new ChangeRequestDomainService();
  });

  // ─── validateCreation ─────────────────────────────────────────────────────

  describe('validateCreation', () => {
    it('accepte un REQUESTER', () => {
      expect(() => svc.validateCreation({ id: 'u1', role: UserRole.REQUESTER })).not.toThrow();
    });

    it.each([UserRole.APPROVER, UserRole.MANAGER, UserRole.READER])(
      'refuse le role %s (R1)',
      (role) => {
        expect(() => svc.validateCreation({ id: 'u1', role })).toThrow(DomainError);
      },
    );
  });

  // ─── validateCancellation ─────────────────────────────────────────────────

  describe('validateCancellation', () => {
    it('accepte le demandeur sur une demande PENDING', () => {
      expect(() =>
        svc.validateCancellation({ id: 'alice', role: UserRole.REQUESTER }, 'alice', ChangeRequestStatus.PENDING),
      ).not.toThrow();
    });

    it('bloque un tiers qui tente d annuler', () => {
      expect(() =>
        svc.validateCancellation({ id: 'bob', role: UserRole.APPROVER }, 'alice', ChangeRequestStatus.PENDING),
      ).toThrow(expect.objectContaining({ code: 'CANCELLATION_FORBIDDEN' }));
    });

    it.each([ChangeRequestStatus.APPROVED, ChangeRequestStatus.REJECTED, ChangeRequestStatus.CANCELLED])(
      'bloque l annulation d une demande au statut %s',
      (status) => {
        expect(() =>
          svc.validateCancellation({ id: 'alice', role: UserRole.REQUESTER }, 'alice', status),
        ).toThrow(expect.objectContaining({ code: 'REQUEST_ALREADY_CLOSED' }));
      },
    );
  });

  // ─── validateDecision ────────────────────────────────────────────────────

  describe('R3 — auto-validation', () => {
    it('bloque le demandeur qui tente de valider sa propre demande', () => {
      const actor = { id: 'alice', role: UserRole.APPROVER };
      expect(() =>
        svc.validateDecision(actor, 'alice', ChangeRequestStatus.PENDING, [], DecisionType.APPROVAL, 'ok', RiskLevel.LOW),
      ).toThrow(expect.objectContaining({ code: 'SELF_APPROVAL_FORBIDDEN' }));
    });
  });

  describe('R8 — demande close', () => {
    it.each([ChangeRequestStatus.APPROVED, ChangeRequestStatus.REJECTED, ChangeRequestStatus.CANCELLED])(
      'bloque toute decision sur une demande au statut %s',
      (status) => {
        const actor = { id: 'bob', role: UserRole.APPROVER };
        expect(() =>
          svc.validateDecision(actor, 'alice', status, [], DecisionType.APPROVAL, 'ok', RiskLevel.LOW),
        ).toThrow(expect.objectContaining({ code: 'REQUEST_ALREADY_CLOSED' }));
      },
    );
  });

  describe('R5 — role insuffisant', () => {
    it('bloque un READER', () => {
      const actor = { id: 'dave', role: UserRole.READER };
      expect(() =>
        svc.validateDecision(actor, 'alice', ChangeRequestStatus.PENDING, [], DecisionType.APPROVAL, 'ok', RiskLevel.LOW),
      ).toThrow(expect.objectContaining({ code: 'INSUFFICIENT_ROLE' }));
    });

    it('bloque un REQUESTER different du demandeur', () => {
      const actor = { id: 'eve', role: UserRole.REQUESTER };
      expect(() =>
        svc.validateDecision(actor, 'alice', ChangeRequestStatus.PENDING, [], DecisionType.APPROVAL, 'ok', RiskLevel.LOW),
      ).toThrow(expect.objectContaining({ code: 'INSUFFICIENT_ROLE' }));
    });

    it('bloque un APPROVER sur une demande MEDIUM', () => {
      const actor = { id: 'bob', role: UserRole.APPROVER };
      expect(() =>
        svc.validateDecision(actor, 'alice', ChangeRequestStatus.PENDING, [], DecisionType.APPROVAL, 'ok', RiskLevel.MEDIUM),
      ).toThrow(expect.objectContaining({ code: 'INSUFFICIENT_ROLE' }));
    });

    it('bloque un APPROVER pour refuser une demande HIGH', () => {
      const actor = { id: 'bob', role: UserRole.APPROVER };
      expect(() =>
        svc.validateDecision(actor, 'alice', ChangeRequestStatus.PENDING, [], DecisionType.REJECTION, 'ko', RiskLevel.HIGH),
      ).toThrow(expect.objectContaining({ code: 'INSUFFICIENT_ROLE' }));
    });
  });

  describe('R4 — justification manquante', () => {
    it.each(['', '   '])('bloque une justification vide ou blanche ("%s")', (justification) => {
      const actor = { id: 'bob', role: UserRole.APPROVER };
      expect(() =>
        svc.validateDecision(actor, 'alice', ChangeRequestStatus.PENDING, [], DecisionType.APPROVAL, justification, RiskLevel.LOW),
      ).toThrow(expect.objectContaining({ code: 'MISSING_JUSTIFICATION' }));
    });
  });

  describe('R6 — decision dupliquee', () => {
    it('bloque un valideur qui a deja decide', () => {
      const actor = { id: 'bob', role: UserRole.APPROVER };
      const existing = [makeDecision({ deciderId: 'bob' })];
      expect(() =>
        svc.validateDecision(actor, 'alice', ChangeRequestStatus.PENDING, existing, DecisionType.APPROVAL, 'ok', RiskLevel.HIGH),
      ).toThrow(expect.objectContaining({ code: 'DUPLICATE_DECISION' }));
    });
  });

  describe('cas nominal accepte', () => {
    it('accepte un APPROVER sur LOW', () => {
      const actor = { id: 'bob', role: UserRole.APPROVER };
      expect(() =>
        svc.validateDecision(actor, 'alice', ChangeRequestStatus.PENDING, [], DecisionType.APPROVAL, 'OK', RiskLevel.LOW),
      ).not.toThrow();
    });

    it('accepte un MANAGER sur MEDIUM', () => {
      const actor = { id: 'carol', role: UserRole.MANAGER };
      expect(() =>
        svc.validateDecision(actor, 'alice', ChangeRequestStatus.PENDING, [], DecisionType.APPROVAL, 'OK', RiskLevel.MEDIUM),
      ).not.toThrow();
    });
  });

  // ─── computeNewStatus ────────────────────────────────────────────────────

  describe('computeNewStatus', () => {
    it('LOW — 1 approbation suffit -> APPROVED', () => {
      const result = svc.computeNewStatus(DecisionType.APPROVAL, RiskLevel.LOW, [], {
        deciderId: 'bob',
        type: DecisionType.APPROVAL,
        deciderRole: UserRole.APPROVER,
      });
      expect(result).toBe(ChangeRequestStatus.APPROVED);
    });

    it('MEDIUM — MANAGER approuve -> APPROVED', () => {
      const result = svc.computeNewStatus(DecisionType.APPROVAL, RiskLevel.MEDIUM, [], {
        deciderId: 'carol',
        type: DecisionType.APPROVAL,
        deciderRole: UserRole.MANAGER,
      });
      expect(result).toBe(ChangeRequestStatus.APPROVED);
    });

    it('HIGH — seulement APPROVER -> reste PENDING', () => {
      const result = svc.computeNewStatus(DecisionType.APPROVAL, RiskLevel.HIGH, [], {
        deciderId: 'bob',
        type: DecisionType.APPROVAL,
        deciderRole: UserRole.APPROVER,
      });
      expect(result).toBe(ChangeRequestStatus.PENDING);
    });

    it('HIGH — APPROVER deja present + MANAGER -> APPROVED', () => {
      const existing = [makeDecision({ deciderId: 'bob', deciderRole: UserRole.APPROVER, type: DecisionType.APPROVAL })];
      const result = svc.computeNewStatus(DecisionType.APPROVAL, RiskLevel.HIGH, existing, {
        deciderId: 'carol',
        type: DecisionType.APPROVAL,
        deciderRole: UserRole.MANAGER,
      });
      expect(result).toBe(ChangeRequestStatus.APPROVED);
    });

    it('tout refus -> REJECTED immediatement', () => {
      const result = svc.computeNewStatus(DecisionType.REJECTION, RiskLevel.HIGH, [], {
        deciderId: 'carol',
        type: DecisionType.REJECTION,
        deciderRole: UserRole.MANAGER,
      });
      expect(result).toBe(ChangeRequestStatus.REJECTED);
    });
  });
});
