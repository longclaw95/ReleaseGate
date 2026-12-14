export enum UserRole {
  REQUESTER = 'REQUESTER',
  APPROVER = 'APPROVER',
  MANAGER = 'MANAGER',
  READER = 'READER',
}

export enum RiskLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export enum ChangeRequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

export enum DecisionType {
  APPROVAL = 'APPROVAL',
  REJECTION = 'REJECTION',
}

export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}
