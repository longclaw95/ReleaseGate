import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'ReleaseGate',
  description: 'Gestion des demandes de changement',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 720, margin: '2rem auto', padding: '0 1rem' }}>
        <header style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '1rem', marginBottom: '2rem' }}>
          <h1 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600 }}>
            <a href="/" style={{ textDecoration: 'none', color: 'inherit' }}>ReleaseGate</a>
          </h1>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
