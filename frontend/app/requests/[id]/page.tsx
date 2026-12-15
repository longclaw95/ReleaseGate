'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  getChangeRequest,
  getHistory,
  decide,
  cancelChangeRequest,
  type ChangeRequest,
  type AuditEntry,
  type DecisionType,
  type UserRole,
} from '@/lib/api';

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  PENDING:   { label: 'En attente',  color: '#d97706' },
  APPROVED:  { label: 'Approuvée',   color: '#16a34a' },
  REJECTED:  { label: 'Refusée',     color: '#dc2626' },
  CANCELLED: { label: 'Annulée',     color: '#6b7280' },
};

const RISK_LABELS: Record<string, string> = { LOW: 'Faible', MEDIUM: 'Moyen', HIGH: 'Élevé' };

function Badge({ status }: { status: string }) {
  const { label, color } = STATUS_LABELS[status] ?? { label: status, color: '#6b7280' };
  return (
    <span style={{
      display: 'inline-block', padding: '2px 10px', borderRadius: 999,
      background: color + '1a', color, fontWeight: 600, fontSize: '0.8rem',
    }}>
      {label}
    </span>
  );
}

export default function RequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [cr, setCr] = useState<ChangeRequest | null>(null);
  const [history, setHistory] = useState<AuditEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [actor, setActor] = useState({ id: '', role: 'APPROVER' as UserRole });
  const [decisionType, setDecisionType] = useState<DecisionType>('APPROVAL');
  const [justification, setJustification] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      const [data, hist] = await Promise.all([getChangeRequest(id), getHistory(id)]);
      setCr(data);
      setHistory(hist);
    } catch (err: unknown) {
      const msg = typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message: unknown }).message)
        : 'Demande introuvable';
      setError(msg);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function handleDecide(e: React.FormEvent) {
    e.preventDefault();
    setActionError(null);
    setLoading(true);
    try {
      await decide(actor, id, { type: decisionType, justification });
      setJustification('');
      await load();
    } catch (err: unknown) {
      const msg = typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message: unknown }).message)
        : 'Erreur inconnue';
      setActionError(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel() {
    if (!confirm('Annuler cette demande ?')) return;
    setActionError(null);
    setLoading(true);
    try {
      await cancelChangeRequest(actor, id);
      await load();
    } catch (err: unknown) {
      const msg = typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message: unknown }).message)
        : 'Erreur inconnue';
      setActionError(msg);
    } finally {
      setLoading(false);
    }
  }

  const input: React.CSSProperties = {
    padding: '0.5rem 0.75rem', border: '1px solid #d1d5db', borderRadius: 6, fontSize: '0.875rem',
  };

  if (error) return <div style={{ color: '#dc2626' }}>{error} — <a href="/requests">Retour</a></div>;
  if (!cr) return <p>Chargement…</p>;

  const isClosed = cr.status !== 'PENDING';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      {/* En-tête */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0 }}>{cr.title}</h2>
          <Badge status={cr.status} />
          <span style={{ fontSize: '0.8rem', color: '#6b7280', background: '#f3f4f6', padding: '2px 8px', borderRadius: 4 }}>
            Risque : {RISK_LABELS[cr.riskLevel]}
          </span>
        </div>
        <p style={{ margin: '0.5rem 0 0', color: '#4b5563' }}>{cr.description}</p>
        <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: '#9ca3af' }}>
          Demandeur : {cr.requesterId} · ID : {cr.id}
        </p>
      </div>

      {/* Décisions existantes */}
      {cr.decisions.length > 0 && (
        <section>
          <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.9rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Décisions
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {cr.decisions.map(d => (
              <div key={d.id} style={{ padding: '0.75rem', background: '#f9fafb', borderRadius: 6, border: '1px solid #e5e7eb' }}>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <Badge status={d.type === 'APPROVAL' ? 'APPROVED' : 'REJECTED'} />
                  <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{d.deciderId}</span>
                  <span style={{ color: '#9ca3af', fontSize: '0.8rem' }}>({d.deciderRole})</span>
                </div>
                <p style={{ margin: '0.4rem 0 0', fontSize: '0.875rem', color: '#4b5563' }}>{d.justification}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Zone d action */}
      {!isClosed && (
        <section style={{ background: '#f9fafb', borderRadius: 8, padding: '1rem', border: '1px solid #e5e7eb' }}>
          <h3 style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Émettre une décision
          </h3>

          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
            <input style={{ ...input, flexGrow: 1 }} value={actor.id}
              onChange={e => setActor(a => ({ ...a, id: e.target.value }))}
              placeholder="Votre identifiant (ex: bob)" />
            <select style={input} value={actor.role}
              onChange={e => setActor(a => ({ ...a, role: e.target.value as UserRole }))}>
              <option value="APPROVER">Valideur</option>
              <option value="MANAGER">Responsable</option>
            </select>
          </div>

          <form onSubmit={handleDecide} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <select style={input} value={decisionType}
                onChange={e => setDecisionType(e.target.value as DecisionType)}>
                <option value="APPROVAL">Approuver</option>
                <option value="REJECTION">Refuser</option>
              </select>
            </div>
            <textarea style={{ ...input, minHeight: 70, resize: 'vertical', fontFamily: 'inherit' }}
              value={justification}
              onChange={e => setJustification(e.target.value)}
              placeholder="Justification obligatoire…"
              required />

            {actionError && (
              <div style={{ padding: '0.6rem', background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 6, color: '#dc2626', fontSize: '0.875rem' }}>
                {actionError}
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button type="submit" disabled={loading}
                style={{ padding: '0.5rem 1.25rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, cursor: 'pointer' }}>
                Confirmer
              </button>
              <button type="button" disabled={loading} onClick={handleCancel}
                style={{ padding: '0.5rem 1.25rem', background: '#fff', color: '#6b7280', border: '1px solid #d1d5db', borderRadius: 6, cursor: 'pointer' }}>
                Annuler la demande
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Historique d audit */}
      <section>
        <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.9rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Historique
        </h3>
        {history.length === 0
          ? <p style={{ color: '#9ca3af', fontSize: '0.875rem' }}>Aucune entrée.</p>
          : (
            <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {history.map(e => (
                <li key={e.id} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', fontSize: '0.875rem' }}>
                  <span style={{ color: '#9ca3af', flexShrink: 0, paddingTop: 1 }}>
                    {new Date(e.occurredAt).toLocaleString('fr-FR')}
                  </span>
                  <span>
                    <strong>{e.actorId}</strong> — {e.action}
                    {e.fromStatus && <span style={{ color: '#9ca3af' }}> ({e.fromStatus} → {e.toStatus})</span>}
                    {e.metadata?.justification && (
                      <span style={{ color: '#4b5563' }}> : « {String(e.metadata.justification)} »</span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          )
        }
      </section>

      <div>
        <button onClick={() => router.push('/requests/new')}
          style={{ padding: '0.5rem 1rem', background: 'none', border: '1px solid #d1d5db', borderRadius: 6, cursor: 'pointer', color: '#374151' }}>
          ← Nouvelle demande
        </button>
      </div>
    </div>
  );
}
