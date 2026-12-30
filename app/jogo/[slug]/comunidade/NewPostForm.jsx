'use client';
import { useRef, useState } from 'react';
import SubmitButton from '@/components/SubmitButton';
import Icon from '@/components/Icons';
import { createPost } from './actions';
import { SPOILER_SCOPES } from '@/lib/format';

const TYPES = [
  ['duvida', 'Dúvida', 'Onde você travou?'],
  ['foto', 'Foto', 'Um título pro seu print'],
  ['discussao', 'Discussão', 'Sobre o que você quer falar?'],
  ['amizade', 'Fazer amigos', 'Que tipo de companhia você procura?'],
];

export default function NewPostForm({ game }) {
  const formRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [type, setType] = useState('duvida');
  const [fileName, setFileName] = useState('');
  const [spoiler, setSpoiler] = useState(false);
  const [scope, setScope] = useState('');
  const [msg, setMsg] = useState(null);
  const hint = TYPES.find((t) => t[0] === type)[2];

  async function action(formData) {
    setMsg(null);
    const res = await createPost(formData);
    if (res?.error) setMsg({ error: res.error });
    else {
      formRef.current?.reset();
      setFileName('');
      setSpoiler(false);
      setScope('');
      setOpen(false);
      setMsg({ ok: 'Publicado.' });
    }
  }

  return (
    <form ref={formRef} action={action} className="stack ln" style={{ paddingTop: 20 }} aria-label="Escrever na conversa">
      <input type="hidden" name="game_id" value={game.id} />
      <input type="hidden" name="slug" value={game.slug} />
      <input type="hidden" name="type" value={type} />
      <label className="sr-only" htmlFor="post-title">Título</label>
      <input id="post-title" className="field" name="title" required minLength={3} maxLength={200} placeholder={open ? hint : 'Pergunta, mostra um print, puxa assunto'} onFocus={() => setOpen(true)} style={{ fontSize: 18 }} />
      {open && (
        <>
          <div className="row" style={{ gap: 6 }} role="group" aria-label="Tipo">
            {TYPES.map(([id, label]) => <button key={id} type="button" className={`opt ${type === id ? 'on' : ''}`} aria-pressed={type === id} onClick={() => setType(id)}>{label}</button>)}
          </div>
          <label className="sr-only" htmlFor="post-body">Texto</label>
          <textarea id="post-body" className="field" name="body" rows={4} maxLength={5000} placeholder="Conta mais, se quiser" />
          <div className="row" style={{ gap: '4px 20px' }}>
            <label className="lk">
              <Icon name="image" size={18} /><span className="ellipsis" style={{ maxWidth: 200 }}>{fileName || (type === 'foto' ? 'Escolher imagem' : 'Juntar imagem')}</span>
              <input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={(e) => setFileName(e.target.files?.[0]?.name || '')} />
            </label>
            <label className="check"><input type="checkbox" name="has_spoiler" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} />Tem spoiler</label>
            <span style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
              <button type="button" className="btn" onClick={() => setOpen(false)}>Fechar</button>
              <SubmitButton pendingText="Publicando…">Publicar</SubmitButton>
            </span>
          </div>
          {spoiler && (
            <div className="stack">
              <label className="form-label">
                O spoiler vai até onde?
                <input className="field" name="spoiler_scope" maxLength={80} value={scope} onChange={(e) => setScope(e.target.value)} placeholder="ex: depois do chefe do capítulo 3" />
              </label>
              <div className="row" style={{ gap: 6 }}>
                {SPOILER_SCOPES.map((s) => <button key={s} type="button" className={`opt ${scope === s ? 'on' : ''}`} onClick={() => setScope(s)}>{s}</button>)}
              </div>
            </div>
          )}
        </>
      )}
      {msg?.error && <p className="error" role="alert">{msg.error}</p>}
      {msg?.ok && <p className="success" role="status">{msg.ok}</p>}
    </form>
  );
}
