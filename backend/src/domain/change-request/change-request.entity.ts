import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { ChangeRequestStatus, RiskLevel } from './types.js';
import { Decision } from './decision.entity.js';
import { AuditEntry } from './audit-entry.entity.js';

@Entity('change_requests')
export class ChangeRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  title: string;

  @Column('text')
  description: string;

  @Column({ type: 'simple-enum', enum: RiskLevel })
  riskLevel: RiskLevel;

  @Column({ type: 'simple-enum', enum: ChangeRequestStatus, default: ChangeRequestStatus.PENDING })
  status: ChangeRequestStatus;

  @Column()
  requesterId: string;

  @OneToMany(() => Decision, (d) => d.changeRequest, { eager: true, cascade: true })
  decisions: Decision[];

  @OneToMany(() => AuditEntry, (a) => a.changeRequest, { cascade: true })
  auditEntries: AuditEntry[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
