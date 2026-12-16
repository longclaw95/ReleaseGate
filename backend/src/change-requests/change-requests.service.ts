import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { ChangeRequest } from '../domain/change-request/change-request.entity.js';
import { Decision } from '../domain/change-request/decision.entity.js';
import { AuditEntry } from '../domain/change-request/audit-entry.entity.js';
import { ChangeRequestDomainService, Actor } from '../domain/change-request/change-request.domain.service.js';
import { ChangeRequestStatus, DecisionType, DomainError } from '../domain/change-request/types.js';
import { CreateChangeRequestDto } from './dto/create-change-request.dto.js';
import { DecideChangeRequestDto } from './dto/decide-change-request.dto.js';

@Injectable()
export class ChangeRequestsService {
  private readonly domainService = new ChangeRequestDomainService();

  constructor(
    @InjectRepository(ChangeRequest)
    private readonly changeRequestRepo: Repository<ChangeRequest>,
    @InjectRepository(Decision)
    private readonly decisionRepo: Repository<Decision>,
    @InjectRepository(AuditEntry)
    private readonly auditRepo: Repository<AuditEntry>,
  ) {}

  async create(actor: Actor, dto: CreateChangeRequestDto): Promise<ChangeRequest> {
    this.mapDomainError(() => this.domainService.validateCreation(actor));

    const cr = this.changeRequestRepo.create({
      id: uuidv4(),
      title: dto.title,
      description: dto.description,
      riskLevel: dto.riskLevel,
      status: ChangeRequestStatus.PENDING,
      requesterId: actor.id,
      decisions: [],
    });

    await this.changeRequestRepo.save(cr);
    await this.saveAudit(cr.id, actor.id, 'CREATED', null, ChangeRequestStatus.PENDING);
    return cr;
  }

  async cancel(actor: Actor, changeRequestId: string): Promise<ChangeRequest> {
    const cr = await this.changeRequestRepo.findOne({ where: { id: changeRequestId } });
    if (!cr) throw new NotFoundException('Demande introuvable');

    this.mapDomainError(() =>
      this.domainService.validateCancellation(actor, cr.requesterId, cr.status),
    );

    const prevStatus = cr.status;
    cr.status = ChangeRequestStatus.CANCELLED;
    await this.changeRequestRepo.save(cr);
    await this.saveAudit(cr.id, actor.id, 'CANCELLED', prevStatus, ChangeRequestStatus.CANCELLED);
    return cr;
  }

  async decide(actor: Actor, changeRequestId: string, dto: DecideChangeRequestDto): Promise<ChangeRequest> {
    const cr = await this.changeRequestRepo.findOne({ where: { id: changeRequestId } });
    if (!cr) throw new NotFoundException('Demande introuvable');

    this.mapDomainError(() =>
      this.domainService.validateDecision(
        actor,
        cr.requesterId,
        cr.status,
        cr.decisions,
        dto.type,
        dto.justification,
        cr.riskLevel,
      ),
    );

    const newDecision = this.decisionRepo.create({
      id: uuidv4(),
      changeRequestId: cr.id,
      deciderId: actor.id,
      deciderRole: actor.role,
      type: dto.type,
      justification: dto.justification,
    });

    // computeNewStatus reçoit les décisions AVANT la nouvelle — on pousse après.
    const newStatus = this.domainService.computeNewStatus(dto.type, cr.riskLevel, cr.decisions, {
      deciderId: actor.id,
      type: dto.type,
      deciderRole: actor.role,
    });

    await this.decisionRepo.save(newDecision);
    cr.decisions.push(newDecision);

    const prevStatus = cr.status;
    cr.status = newStatus;
    await this.changeRequestRepo.save(cr);
    await this.saveAudit(
      cr.id,
      actor.id,
      dto.type === DecisionType.APPROVAL ? 'DECISION_APPROVED' : 'DECISION_REJECTED',
      prevStatus,
      newStatus,
      { justification: dto.justification },
    );

    return cr;
  }

  async findAll(status?: string): Promise<ChangeRequest[]> {
    if (status) {
      if (!Object.values(ChangeRequestStatus).includes(status as ChangeRequestStatus)) {
        throw new BadRequestException(`Statut invalide : ${status}`);
      }
      return this.changeRequestRepo.find({
        where: { status: status as ChangeRequestStatus },
        order: { createdAt: 'DESC' },
      });
    }
    return this.changeRequestRepo.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<ChangeRequest> {
    const cr = await this.changeRequestRepo.findOne({
      where: { id },
      relations: ['auditEntries'],
    });
    if (!cr) throw new NotFoundException('Demande introuvable');
    return cr;
  }

  async getHistory(id: string): Promise<AuditEntry[]> {
    return this.auditRepo.find({ where: { changeRequestId: id }, order: { occurredAt: 'ASC' } });
  }

  private async saveAudit(
    changeRequestId: string,
    actorId: string,
    action: string,
    fromStatus: ChangeRequestStatus | null,
    toStatus: ChangeRequestStatus,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    const entry = this.auditRepo.create({
      id: uuidv4(),
      changeRequestId,
      actorId,
      action,
      fromStatus: fromStatus ?? undefined,
      toStatus,
      metadata: metadata ?? null,
      occurredAt: new Date(),
    });
    await this.auditRepo.save(entry);
  }

  private mapDomainError(fn: () => void): void {
    try {
      fn();
    } catch (err) {
      if (err instanceof DomainError) {
        if (['SELF_APPROVAL_FORBIDDEN', 'INSUFFICIENT_ROLE', 'CANCELLATION_FORBIDDEN'].includes(err.code)) {
          throw new ForbiddenException({ error: err.code, message: err.message });
        }
        throw new ConflictException({ error: err.code, message: err.message });
      }
      throw err;
    }
  }
}
