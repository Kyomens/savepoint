'use client';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icons';

export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const before = document.activeElement;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab') return;
      // mantém o Tab dentro da janela
      const all = [...ref.current.querySelectorAll('a[href], button:not([disabled]), input:not([type=hidden]), textarea, select')];
      const [first, last] = [all[0], all[all.length - 1]];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!ref.current.contains(document.activeElement)) ref.current.querySelector('button')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section ref={ref} className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
          <h2 className="h2">{title}</h2>
          <button type="button" className="icon-btn" style={{ marginRight: -12 }} onClick={onClose} aria-label="Fechar"><Icon name="close" /></button>
        </div>
        {children}
      </section>
    </div>,
    document.body
  );
}
