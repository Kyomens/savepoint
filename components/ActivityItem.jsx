import Link from 'next/link';
import Avatar from './Avatar';
import Cover from './Cover';
import Stars from './Stars';
import OpenChatButton from './OpenChatButton';
import { STATUS_VERB, timeAgo, pct } from '@/lib/format';

// Uma linha do que um amigo fez. "alsoWant" = você também quer jogar.
export default function ActivityItem({ item, alsoWant = false, canChat = false }) {
  const p = item.profiles;
  const g = item.games;
  const game = <Link href={`/jogo/${g.slug}`}><b>{g.name}</b></Link>;
  let text;
  let extra = null;
  if (item.kind === 'platina') {
    text = <>platinou {game}</>;
    if (item.rarity != null) extra = `, só ${pct(item.rarity)} conseguiram`;
  } else if (item.status) {
    text = <>{STATUS_VERB[item.status]} {game}{item.rating ? <> e deu <Stars rating={item.rating} /></> : null}{alsoWant && item.status === 'quero' ? '. Você também quer.' : ''}</>;
    if (alsoWant && item.status === 'quero' && canChat)
      extra = <> · <OpenChatButton username={p.username} className="lk inline" text={`Bora jogar ${g.name}?`}><u>Chamar pra jogar junto</u></OpenChatButton></>;
  } else if (item.rating) {
    text = <>deu <Stars rating={item.rating} /> pra {game}</>;
  } else {
    text = <>escreveu sobre {game}</>;
  }
  if (!extra && item.review) extra = <> · <Link href={`/review/${item.id}`} className="link">{item.has_spoiler ? 'ler a review (tem spoiler)' : 'ler a review'}</Link></>;
  return (
    <li className="act">
      <Avatar profile={p} size={36} />
      <p>
        <Link href={`/u/${p.username}`}><b>{p.display_name || p.username}</b></Link> {text}
        <span className="muted small" style={{ display: 'block' }}>{timeAgo(item.at)}{extra}</span>
      </p>
      <Link href={`/jogo/${g.slug}`} tabIndex={-1} aria-hidden="true"><Cover game={g} width={42} alt={false} /></Link>
    </li>
  );
}
