'use client';
import { useState } from 'react';

// Descrição curta, com "ler mais" quando é comprida
export default function MoreText({ text, max = 280 }) {
  const [open, setOpen] = useState(false);
  if (text.length <= max + 60 || open) return <p className="lead">{text}</p>;
  const cut = text.slice(0, max);
  return (
    <p className="lead">
      {cut.slice(0, cut.lastIndexOf(' '))}…{' '}
      <button type="button" className="lk inline link" onClick={() => setOpen(true)}>ler mais</button>
    </p>
  );
}
