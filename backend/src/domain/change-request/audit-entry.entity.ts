import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { ChangeRequest } from './change-request.entity.js';

@Entity('audit_entries')
export class AuditEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  changeRequestId: string;

  @ManyToOne(() => ChangeRequest, (cr) => cr.auditEntries)
  changeRequest: ChangeRequest;

  @Column()
  actorId: string;

  @Column({ length: 50 })
  action: string;

  @Column({ nullable: true })
  fromStatus: string;

  @Column({ nullable: true })
  toStatus: string;

  @Column({ type: 'simple-json', nullable: true })
  metadata: Record<string, unknown> | null;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  occurredAt: Date;
}
