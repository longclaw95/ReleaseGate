import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { DecisionType, UserRole } from './types.js';
import { ChangeRequest } from './change-request.entity.js';

@Entity('decisions')
@Unique(['changeRequestId', 'deciderId'])
export class Decision {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  changeRequestId: string;

  @ManyToOne(() => ChangeRequest, (cr) => cr.decisions)
  changeRequest: ChangeRequest;

  @Column()
  deciderId: string;

  @Column({ type: 'simple-enum', enum: UserRole })
  deciderRole: UserRole;

  @Column({ type: 'simple-enum', enum: DecisionType })
  type: DecisionType;

  @Column('text')
  justification: string;

  @CreateDateColumn()
  createdAt: Date;
}
