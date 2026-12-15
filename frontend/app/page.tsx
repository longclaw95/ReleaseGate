import Link from 'next/link';

export default function Home() {
  return (
    <div>
      <h2>Bienvenue sur ReleaseGate</h2>
      <p>Gestion des demandes de changement avec workflow d&apos;approbation.</p>
      <nav style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
        <Link
          href="/requests/new"
          style={{
            display: 'inline-block',
            padding: '0.6rem 1.2rem',
            background: '#2563eb',
            color: '#fff',
            borderRadius: 6,
            textDecoration: 'none',
            fontWeight: 500,
          }}
        >
          Nouvelle demande
        </Link>
        <Link
          href="/requests"
          style={{
            display: 'inline-block',
            padding: '0.6rem 1.2rem',
            background: '#f3f4f6',
            color: '#111',
            borderRadius: 6,
            textDecoration: 'none',
            fontWeight: 500,
          }}
        >
          Consulter une demande
        </Link>
      </nav>
    </div>
  );
}
