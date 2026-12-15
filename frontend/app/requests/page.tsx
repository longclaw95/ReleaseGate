'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function RequestsPage() {
  const router = useRouter();
  const [id, setId] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (id.trim()) router.push(`/requests/${id.trim()}`);
  }

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Consulter une demande</h2>
      <p style={{ color: '#6b7280' }}>Entrez l&apos;identifiant de la demande pour voir son état et son historique.</p>
      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.75rem', maxWidth: 480 }}>
        <input
          value={id}
          onChange={e => setId(e.target.value)}
          placeholder="ID de la demande (UUID)"
          required
          style={{
            flexGrow: 1, padding: '0.5rem 0.75rem',
            border: '1px solid #d1d5db', borderRadius: 6, fontSize: '1rem',
          }}
        />
        <button
          type="submit"
          style={{
            padding: '0.5rem 1.25rem', background: '#2563eb', color: '#fff',
            border: 'none', borderRadius: 6, fontWeight: 600, cursor: 'pointer',
          }}
        >
          Ouvrir
        </button>
      </form>
    </div>
  );
}
