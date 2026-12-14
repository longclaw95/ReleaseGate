import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChangeRequest } from '../domain/change-request/change-request.entity.js';
import { Decision } from '../domain/change-request/decision.entity.js';
import { AuditEntry } from '../domain/change-request/audit-entry.entity.js';
import { ChangeRequestsController } from './change-requests.controller.js';
import { ChangeRequestsService } from './change-requests.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([ChangeRequest, Decision, AuditEntry])],
  controllers: [ChangeRequestsController],
  providers: [ChangeRequestsService],
})
export class ChangeRequestsModule {}
