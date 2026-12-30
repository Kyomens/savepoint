import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="container page stack narrow" style={{ gap: 18, paddingTop: 80 }}>
      <h1 className="display" style={{ fontSize: 'clamp(72px, 14vw, 140px)' }}>Game over</h1>
      <p className="lead">Essa página não existe, ou alguém apagou.</p>
      <div><Link href="/" className="btn">Voltar pro início</Link></div>
    </main>
  );
}
