'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createChangeRequest, type RiskLevel, type UserRole } from '@/lib/api';

const RISK_LABELS: Record<RiskLevel, string> = {
  LOW: 'Faible',
  MEDIUM: 'Moyen',
  HIGH: 'Élevé',
};

export default function NewRequestPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: '',
    description: '',
    riskLevel: 'LOW' as RiskLevel,
    userId: '',
    userRole: 'REQUESTER' as UserRole,
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const cr = await createChangeRequest(
        { id: form.userId, role: form.userRole },
        { title: form.title, description: form.description, riskLevel: form.riskLevel },
      );
      router.push(`/requests/${cr.id}`);
    } catch (err: unknown) {
      const msg = typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message: unknown }).message)
        : 'Erreur inconnue';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  const field: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 4 };
  const input: React.CSSProperties = {
    padding: '0.5rem 0.75rem', border: '1px solid #d1d5db', borderRadius: 6, fontSize: '1rem',
  };
  const label: React.CSSProperties = { fontWeight: 500, fontSize: '0.875rem', color: '#374151' };

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Nouvelle demande de changement</h2>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: 480 }}>

        <fieldset style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '0.75rem 1rem' }}>
          <legend style={{ fontWeight: 600, fontSize: '0.875rem', color: '#6b7280', padding: '0 0.25rem' }}>
            Identité (simulée)
          </legend>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.5rem' }}>
            <div style={field}>
              <label style={label}>Identifiant utilisateur</label>
              <input
                style={input}
                value={form.userId}
                onChange={e => setForm(f => ({ ...f, userId: e.target.value }))}
                placeholder="ex: alice"
                required
              />
            </div>
            <div style={field}>
              <label style={label}>Rôle</label>
              <select
                style={input}
                value={form.userRole}
                onChange={e => setForm(f => ({ ...f, userRole: e.target.value as UserRole }))}
              >
                <option value="REQUESTER">Demandeur</option>
                <option value="APPROVER">Valideur</option>
                <option value="MANAGER">Responsable</option>
              </select>
            </div>
          </div>
        </fieldset>

        <div style={field}>
          <label style={label}>Titre</label>
          <input
            style={input}
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            placeholder="ex: Mise à jour des timeouts"
            minLength={3}
            required
          />
        </div>

        <div style={field}>
          <label style={label}>Description</label>
          <textarea
            style={{ ...input, minHeight: 100, resize: 'vertical', fontFamily: 'inherit' }}
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            placeholder="Décrivez le changement et son impact..."
            required
          />
        </div>

        <div style={field}>
          <label style={label}>Niveau de risque</label>
          <select
            style={input}
            value={form.riskLevel}
            onChange={e => setForm(f => ({ ...f, riskLevel: e.target.value as RiskLevel }))}
          >
            {(Object.keys(RISK_LABELS) as RiskLevel[]).map(r => (
              <option key={r} value={r}>{RISK_LABELS[r]}</option>
            ))}
          </select>
        </div>

        {error && (
          <div style={{ padding: '0.75rem', background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 6, color: '#dc2626', fontSize: '0.875rem' }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '0.65rem 1.5rem', background: loading ? '#93c5fd' : '#2563eb',
            color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600,
            fontSize: '1rem', cursor: loading ? 'not-allowed' : 'pointer', alignSelf: 'flex-start',
          }}
        >
          {loading ? 'Envoi…' : 'Soumettre la demande'}
        </button>
      </form>
    </div>
  );
}
