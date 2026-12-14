import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChangeRequest } from './domain/change-request/change-request.entity.js';
import { Decision } from './domain/change-request/decision.entity.js';
import { AuditEntry } from './domain/change-request/audit-entry.entity.js';
import { ChangeRequestsModule } from './change-requests/change-requests.module.js';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'better-sqlite3',
      database: process.env.DATABASE_PATH ?? 'releasegate.db',
      entities: [ChangeRequest, Decision, AuditEntry],
      synchronize: true,
    }),
    ChangeRequestsModule,
  ],
})
export class AppModule {}
