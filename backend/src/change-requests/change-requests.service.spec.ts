import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ChangeRequestsService } from './change-requests.service.js';
import { ChangeRequest } from '../domain/change-request/change-request.entity.js';
import { Decision } from '../domain/change-request/decision.entity.js';
import { AuditEntry } from '../domain/change-request/audit-entry.entity.js';
import { Actor } from '../domain/change-request/change-request.domain.service.js';
import { ChangeRequestStatus, DecisionType, RiskLevel, UserRole } from '../domain/change-request/types.js';

function makeRepo() {
  return {
    create: vi.fn((dto: object) => ({ ...dto })),
    save: vi.fn(async (entity: object) => entity),
    findOne: vi.fn(),
    find: vi.fn(async () => []),
  };
}

function pendingCr(overrides: Partial<ChangeRequest> = {}): ChangeRequest {
  return {
    id: 'cr-1',
    title: 'Config',
    description: 'Desc',
    riskLevel: RiskLevel.LOW,
    status: ChangeRequestStatus.PENDING,
    requesterId: 'alice',
    decisions: [],
    auditEntries: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe('ChangeRequestsService', () => {
  let service: ChangeRequestsService;
  let crRepo: ReturnType<typeof makeRepo>;
  let decisionRepo: ReturnType<typeof makeRepo>;
  let auditRepo: ReturnType<typeof makeRepo>;

  const alice: Actor = { id: 'alice', role: UserRole.REQUESTER };
  const bob: Actor = { id: 'bob', role: UserRole.APPROVER };
  const carol: Actor = { id: 'carol', role: UserRole.MANAGER };

  beforeEach(async () => {
    crRepo = makeRepo();
    decisionRepo = makeRepo();
    auditRepo = makeRepo();

    const module = await Test.createTestingModule({
      providers: [
        ChangeRequestsService,
        { provide: getRepositoryToken(ChangeRequest), useValue: crRepo },
        { provide: getRepositoryToken(Decision), useValue: decisionRepo },
        { provide: getRepositoryToken(AuditEntry), useValue: auditRepo },
      ],
    }).compile();

    service = module.get(ChangeRequestsService);
  });

  // ── create ───────────────────────────────────────────────────────────────────

  describe('create', () => {
    it('crée une demande PENDING et enregistre un audit', async () => {
      const cr = await service.create(alice, { title: 'Config', description: 'Desc', riskLevel: RiskLevel.LOW });

      expect(cr.status).toBe(ChangeRequestStatus.PENDING);
      expect(cr.requesterId).toBe('alice');
      expect(crRepo.save).toHaveBeenCalledOnce();
      expect(auditRepo.save).toHaveBeenCalledOnce();
    });

    it('lève ForbiddenException si le role n est pas REQUESTER (R1)', async () => {
      await expect(
        service.create(bob, { title: 'Config', description: 'Desc', riskLevel: RiskLevel.LOW }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  // ── cancel ───────────────────────────────────────────────────────────────────

  describe('cancel', () => {
    beforeEach(() => {
      crRepo.findOne.mockResolvedValue(pendingCr());
    });

    it('passe la demande à CANCELLED (R8)', async () => {
      const cr = await service.cancel(alice, 'cr-1');
      expect(cr.status).toBe(ChangeRequestStatus.CANCELLED);
      expect(auditRepo.save).toHaveBeenCalledOnce();
    });

    it('lève NotFoundException si id inconnu', async () => {
      crRepo.findOne.mockResolvedValue(null);
      await expect(service.cancel(alice, 'unknown')).rejects.toThrow(NotFoundException);
    });

    it('lève ForbiddenException si tiers tente d annuler', async () => {
      await expect(service.cancel(bob, 'cr-1')).rejects.toThrow(ForbiddenException);
    });

    it('lève ConflictException si la demande est déjà close', async () => {
      crRepo.findOne.mockResolvedValue(pendingCr({ status: ChangeRequestStatus.APPROVED }));
      await expect(service.cancel(alice, 'cr-1')).rejects.toThrow(ConflictException);
    });
  });

  // ── decide ───────────────────────────────────────────────────────────────────

  describe('decide', () => {
    beforeEach(() => {
      crRepo.findOne.mockResolvedValue(pendingCr());
    });

    it('LOW — 1 approbation suffit → APPROVED', async () => {
      const cr = await service.decide(bob, 'cr-1', { type: DecisionType.APPROVAL, justification: 'RAS' });
      expect(cr.status).toBe(ChangeRequestStatus.APPROVED);
      expect(decisionRepo.save).toHaveBeenCalledOnce();
      expect(auditRepo.save).toHaveBeenCalledOnce();
    });

    it('lève ForbiddenException (auto-approbation, R3)', async () => {
      await expect(
        service.decide({ id: 'alice', role: UserRole.APPROVER }, 'cr-1', {
          type: DecisionType.APPROVAL,
          justification: 'OK',
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('lève ConflictException (justification vide, R4)', async () => {
      await expect(
        service.decide(bob, 'cr-1', { type: DecisionType.APPROVAL, justification: '' }),
      ).rejects.toThrow(ConflictException);
    });

    it('HIGH — APPROVER seul reste PENDING', async () => {
      crRepo.findOne.mockResolvedValue(pendingCr({ riskLevel: RiskLevel.HIGH }));
      const cr = await service.decide(bob, 'cr-1', { type: DecisionType.APPROVAL, justification: 'OK' });
      expect(cr.status).toBe(ChangeRequestStatus.PENDING);
    });

    it('refus immédiat → REJECTED (R7)', async () => {
      const cr = await service.decide(carol, 'cr-1', { type: DecisionType.REJECTION, justification: 'Non' });
      expect(cr.status).toBe(ChangeRequestStatus.REJECTED);
    });

    it('lève NotFoundException si id inconnu', async () => {
      crRepo.findOne.mockResolvedValue(null);
      await expect(
        service.decide(bob, 'unknown', { type: DecisionType.APPROVAL, justification: 'OK' }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
