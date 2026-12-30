'use client';
import { useState, useTransition } from 'react';
import Link from 'next/link';
import { saveEntry } from './actions';
import { PartialStar } from '@/components/Stars';
import { SPOILER_SCOPES } from '@/lib/format';

const STATUSES = [
  ['jogando', 'Jogando'],
  ['zerado', 'Zerado'],
  ['quero', 'Quero jogar'],
  ['abandonado', 'Larguei'],
];
const label = (n) => `${String(n / 2).replace('.', ',')} ${n === 2 ? 'estrela' : 'estrelas'}`;

function StarPicker({ value, onChange }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="pick" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n}>
          <PartialStar size={32} fill={shown >= n * 2 ? 1 : shown === n * 2 - 1 ? 0.5 : 0} />
          {[n * 2 - 1, n * 2].map((v, i) => (
            <button key={v} type="button" aria-label={label(v)} aria-pressed={value === v} style={i ? { right: 0 } : { left: 0 }}
              onMouseEnter={() => setHover(v)} onClick={() => { setHover(0); onChange(value === v ? 0 : v); }} />
          ))}
        </span>
      ))}
    </div>
  );
}

export default function EntryForm({ game, entry, loggedIn }) {
  const [status, setStatus] = useState(entry?.status || '');
  const [rating, setRating] = useState(entry?.rating || 0);
  const [review, setReview] = useState(entry?.review || '');
  const [spoiler, setSpoiler] = useState(!!entry?.has_spoiler);
  const [scope, setScope] = useState(entry?.spoiler_scope || '');
  const [finishedAt, setFinishedAt] = useState(entry?.finished_at || '');
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(!!entry?.review);
  const [msg, setMsg] = useState(null);
  const [pending, startTransition] = useTransition();

  if (!loggedIn) {
    return (
      <div className="stack">
        <p>Já jogou? Entra e anota.</p>
        <Link href="/cadastro" className="btn btn-accent">Criar conta</Link>
        <Link href="/entrar" className="btn">Já tenho conta</Link>
      </div>
    );
  }

  function save(next = {}) {
    const fd = new FormData();
    fd.set('game_id', game.id);
    fd.set('slug', game.slug);
    fd.set('status', next.status ?? status);
    fd.set('rating', next.rating ?? rating);
    fd.set('finished_at', next.finishedAt ?? finishedAt);
    // O texto só vai junto quando a pessoa clica em "Publicar"
    if (next.publish) {
      fd.set('publish', '1');
      fd.set('review', review);
      if (spoiler) {
        fd.set('has_spoiler', 'on');
        fd.set('spoiler_scope', scope);
      }
    }
    setMsg(null);
    startTransition(async () => {
      const res = await saveEntry(fd);
      setMsg(res?.error ? { error: res.error } : { ok: next.publish ? 'Publicado.' : 'Salvo.' });
      if (!res?.error && next.publish) {
        setSaved(!!review.trim());
        setOpen(false);
      }
      if (!res?.error) setTimeout(() => setMsg(null), 2500);
    });
  }

  const today = new Date().toLocaleDateString('en-CA');
  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="status" role="group" aria-label="Status">
        {STATUSES.map(([id, text]) => (
          <button key={id} type="button" aria-pressed={status === id}
            onClick={() => {
              const s = status === id ? '' : id;
              const d = s === 'zerado' ? today : '';
              setStatus(s);
              setFinishedAt(d);
              save({ status: s, finishedAt: d });
            }}>
            {text}
          </button>
        ))}
      </div>
      <div>
        <p className="muted small">Sua nota{rating ? `: ${label(rating)}` : ''}</p>
        <StarPicker value={rating} onChange={(r) => { setRating(r); save({ rating: r }); }} />
      </div>
      {status === 'zerado' && (
        <label className="date-line">
          <span className="muted">Zerei em</span>
          <input className="field" type="date" value={finishedAt} max={today}
            onChange={(e) => { setFinishedAt(e.target.value); if (!e.target.value || e.target.value >= '1970-01-01') save({ finishedAt: e.target.value }); }} />
        </label>
      )}
      {open ? (
        <div className="stack">
          <label className="form-label">
            <span className="sr-only">Sua review</span>
            <textarea className="field" rows={6} maxLength={5000} autoFocus value={review} onChange={(e) => setReview(e.target.value)} placeholder="Fala como você falaria pra um amigo." />
          </label>
          <label className="check"><input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} />Tem spoiler</label>
          {spoiler && (
            <div className="stack">
              <label className="form-label">
                O spoiler vai até onde?
                <input className="field" maxLength={80} value={scope} onChange={(e) => setScope(e.target.value)} placeholder="ex: depois do capítulo 5" />
                <span className="hint">Quem já passou desse ponto pode ler sem medo.</span>
              </label>
              <div className="row" style={{ gap: 6 }}>
                {SPOILER_SCOPES.map((s) => <button key={s} type="button" className={`opt ${scope === s ? 'on' : ''}`} onClick={() => setScope(s)}>{s}</button>)}
              </div>
            </div>
          )}
          <div className="row">
            <button type="button" className="btn btn-accent" disabled={pending} onClick={() => save({ publish: true })}>{pending ? 'Salvando…' : 'Publicar'}</button>
            <button type="button" className="btn" onClick={() => setOpen(false)}>Fechar</button>
          </div>
        </div>
      ) : (
        <button type="button" className={`btn ${saved ? '' : 'btn-accent'}`} style={{ minHeight: 50 }} onClick={() => setOpen(true)}>{saved ? 'Editar sua review' : 'Escrever review'}</button>
      )}
      <p className={`small ${msg?.error ? 'error' : 'muted'}`} aria-live="polite" style={{ minHeight: 21, marginTop: -6 }}>
        {pending ? 'Salvando…' : msg?.error || msg?.ok}
      </p>
    </div>
  );
}
