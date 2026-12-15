const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type ChangeRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type DecisionType = 'APPROVAL' | 'REJECTION';
export type UserRole = 'REQUESTER' | 'APPROVER' | 'MANAGER' | 'READER';

export interface Decision {
  id: string;
  deciderId: string;
  deciderRole: UserRole;
  type: DecisionType;
  justification: string;
  createdAt: string;
}

export interface ChangeRequest {
  id: string;
  title: string;
  description: string;
  riskLevel: RiskLevel;
  status: ChangeRequestStatus;
  requesterId: string;
  decisions: Decision[];
  createdAt: string;
  updatedAt: string;
}

export interface AuditEntry {
  id: string;
  actorId: string;
  action: string;
  fromStatus: ChangeRequestStatus | null;
  toStatus: ChangeRequestStatus;
  metadata: Record<string, unknown> | null;
  occurredAt: string;
}

export interface Actor {
  id: string;
  role: UserRole;
}

function headers(actor: Actor): HeadersInit {
  return {
    'Content-Type': 'application/json',
    'x-user-id': actor.id,
    'x-user-role': actor.role,
  };
}

export async function createChangeRequest(
  actor: Actor,
  body: { title: string; description: string; riskLevel: RiskLevel },
): Promise<ChangeRequest> {
  const res = await fetch(`${API_URL}/change-requests`, {
    method: 'POST',
    headers: headers(actor),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await res.json();
  return res.json();
}

export async function getChangeRequest(id: string): Promise<ChangeRequest> {
  const res = await fetch(`${API_URL}/change-requests/${id}`);
  if (!res.ok) throw await res.json();
  return res.json();
}

export async function getHistory(id: string): Promise<AuditEntry[]> {
  const res = await fetch(`${API_URL}/change-requests/${id}/history`);
  if (!res.ok) throw await res.json();
  return res.json();
}

export async function decide(
  actor: Actor,
  id: string,
  body: { type: DecisionType; justification: string },
): Promise<ChangeRequest> {
  const res = await fetch(`${API_URL}/change-requests/${id}/decisions`, {
    method: 'POST',
    headers: headers(actor),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await res.json();
  return res.json();
}

export async function cancelChangeRequest(actor: Actor, id: string): Promise<ChangeRequest> {
  const res = await fetch(`${API_URL}/change-requests/${id}`, {
    method: 'DELETE',
    headers: headers(actor),
  });
  if (!res.ok) throw await res.json();
  return res.json();
}
