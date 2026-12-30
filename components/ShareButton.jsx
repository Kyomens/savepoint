'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react';
import Modal from './Modal';
import Icon from './Icons';

// Compartilhar: mostra a imagem pronta e manda para WhatsApp, Instagram etc.
export default function ShareButton({ path, image, text, fileName = 'savepoint.png', className = 'lk', children = 'Compartilhar', icon = true }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState(null);
  const [src, setSrc] = useState('');
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || file) return;
    let url;
    let off = false;
    setFailed(false);
    fetch(image)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error('imagem'))))
      .then((b) => {
        if (off) return;
        url = URL.createObjectURL(b);
        setSrc(url);
        setFile(new File([b], fileName, { type: 'image/png' }));
      })
      .catch(() => !off && setFailed(true));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, image, fileName]);

  const link = () => `${window.location.origin}${path}`;
  const canFile = typeof navigator !== 'undefined' && !!file && !!navigator.canShare?.({ files: [file] });
  const canShare = typeof navigator !== 'undefined' && !!navigator.share;

  async function send() {
    try {
      if (canFile) await navigator.share({ files: [file], text: `${text} ${link()}` });
      else await navigator.share({ title: 'Savepoint', text, url: link() });
      setOpen(false);
    } catch {} // a pessoa fechou a janela do celular
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copie o link:', link());
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>{icon && <Icon name="share" size={17} />}{children}</button>
      {open && (
        <Modal title="Compartilhar" onClose={() => setOpen(false)}>
          {src ? <img src={src} alt="Prévia da imagem" className="card-preview" /> : <div className="card-preview" role="status" style={{ display: 'grid', placeItems: 'center' }}><span className="muted small">{failed ? 'A imagem não carregou.' : 'Montando a imagem…'}</span></div>}
          <div className="row">
            {canShare && <button type="button" className="btn btn-solid" onClick={send} disabled={!file && !failed}>Mandar pra alguém</button>}
            {file && <a className={`btn ${canShare ? '' : 'btn-solid'}`} href={src} download={fileName}>Baixar imagem</a>}
            <button type="button" className="btn" onClick={copy}>{copied ? 'Link copiado' : 'Copiar link'}</button>
          </div>
        </Modal>
      )}
    </>
  );
}
