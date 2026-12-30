'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Modal from './Modal';
import Cover from './Cover';

// Botão "Anotar jogo": busca o jogo e leva direto para a página dele
export default function QuickLog({ className = 'btn btn-accent main-btn', children = 'Anotar jogo' }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open || q.trim().length < 2) {
      setHits(null);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/jogos/busca?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        setHits(res.ok ? await res.json() : []);
        setLoading(false);
      } catch (e) {
        if (e.name !== 'AbortError') setLoading(false);
      }
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, open]);

  // Na página do jogo o botão principal é "Escrever review"
  if (/^\/jogo\/[^/]+$/.test(path) && className.includes('main-btn')) return null;

  return (
    <>
      <button type="button" className={className} onClick={() => { setQ(''); setOpen(true); }}>{children}</button>
      {open && (
        <Modal title="Que jogo você quer anotar?" onClose={() => setOpen(false)}>
          <label className="sr-only" htmlFor="anotar-busca">Nome do jogo</label>
          <input id="anotar-busca" className="field" type="search" autoFocus autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome do jogo" />
          <div aria-live="polite">
            {loading && !hits && <p className="muted small">Procurando…</p>}
            {hits?.length === 0 && !loading && <p className="muted small">Não achei. Tenta o nome em inglês.</p>}
            {hits?.slice(0, 7).map((g) => (
              <Link key={g.id} href={`/jogo/${g.slug}`} className="hit">
                <Cover game={g} width={40} alt={false} />
                <span><b>{g.name}</b>{g.release_year ? <span className="muted small"><br />{g.release_year}</span> : null}</span>
              </Link>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
