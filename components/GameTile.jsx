import Link from 'next/link';
import Cover from './Cover';
import Stars from './Stars';
import Icon from './Icons';
import { excerpt } from '@/lib/format';

// Capa + a nota que a pessoa deu + trecho da review (usado no perfil)
export default function GameTile({ entry, platinum = false }) {
  const g = entry.games;
  if (!g) return null;
  return (
    <div className="tile">
      <Link href={`/jogo/${g.slug}`} title={g.name}><Cover game={g} tag={platinum ? <><Icon name="cup" size={15} />Platina</> : null} /></Link>
      <Link href={`/jogo/${g.slug}`} className="clamp2"><b>{g.name}</b></Link>
      {entry.rating ? <Stars rating={entry.rating} size={14} /> : null}
      {entry.review && (
        <Link href={`/review/${entry.id}`} className="muted">{entry.has_spoiler ? 'Escreveu, mas tem spoiler' : excerpt(entry.review, 70).text}</Link>
      )}
    </div>
  );
}
