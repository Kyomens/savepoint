'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { importPlatinums } from '@/app/jogo/[slug]/actions';
import { plural } from '@/lib/format';

// Procura todas as platinas da pessoa na Steam, mostrando o andamento
export default function SteamImport({ linked, empty = false }) {
  const router = useRouter();
  const [state, setState] = useState(null); // { seen, total, found, done, error }

  async function run() {
    let offset = 0;
    const found = [];
    setState({ seen: 0, total: 0, found });
    while (offset !== null) {
      let r;
      try {
        r = await importPlatinums(offset);
      } catch {
        r = { error: 'A conexão caiu no meio. Tenta de novo.' };
      }
      if (r.error) return setState({ error: r.error, found });
      found.push(...r.found);
      setState({ seen: r.seen, total: r.total, found: [...found], done: r.next === null });
      offset = r.next;
    }
    router.refresh();
  }

  if (!linked)
    return (
      <p className={empty ? 'empty' : 'muted small'}>
        <Link href="/configuracoes" className="link">Liga sua Steam</Link> e suas platinas vêm pra cá sozinhas. As mais raras ficam maiores.
      </p>
    );
  const running = state && !state.done && !state.error;
  return (
    <div className={empty ? 'ln' : ''} style={{ paddingTop: empty ? 20 : 12, display: 'grid', gap: 10, justifyItems: 'start' }}>
      {empty && !state && <p className="muted">Sua Steam já tá ligada. Falta só olhar o que você platinou.</p>}
      {!running && !state?.done && <button type="button" className={empty ? 'btn' : 'lk'} onClick={run}>{empty ? 'Puxar minhas platinas' : 'Procurar platinas novas na Steam'}</button>}
      <p aria-live="polite" className={state?.error ? 'error' : 'muted'}>
        {running && (state.total ? `Olhei ${state.seen} de ${state.total} jogos${state.found.length ? `, achei ${state.found.length}` : ''}…` : 'Abrindo sua Steam…')}
        {state?.done && (state.found.length ? `Pronto: ${plural(state.found.length, 'platina', 'platinas')} em ${state.total} jogos.` : `Olhei seus ${state.total} jogos e não achei nenhuma platina ainda.`)}
        {state?.error}
      </p>
      {running && state.total > 0 && <div className="bar" style={{ width: 'min(320px, 100%)' }}><span style={{ width: `${(state.seen / state.total) * 100}%` }} /></div>}
    </div>
  );
}
