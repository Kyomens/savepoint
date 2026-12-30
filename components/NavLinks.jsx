'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  ['/', 'Início', (p) => p === '/' || p === '/reviews' || p === '/amigos'],
  ['/jogos', 'Jogos', (p) => p.startsWith('/jogo')],
  ['/pessoas', 'Pessoas', (p) => p.startsWith('/pessoas')],
];

export default function NavLinks() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Principal">
      {LINKS.map(([href, label, on]) => (
        <Link key={href} href={href} aria-current={on(path) ? 'page' : undefined}>{label}</Link>
      ))}
    </nav>
  );
}
