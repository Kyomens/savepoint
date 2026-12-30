import Link from 'next/link';
import SubmitButton from './SubmitButton';
import { toggleMonthly } from '@/app/social-actions';
import { monthName, dayKey, plural } from '@/lib/format';

const nameOf = (p) => p?.display_name || p?.username;

// "Dudu, Nanda e mais 11 já entraram"
function whoJoined(joins, userId) {
  const others = joins.filter((j) => j.user_id !== userId);
  const me = joins.length > others.length;
  if (!joins.length) return 'Ninguém entrou ainda.';
  if (me && !others.length) return 'Só você por enquanto. Chama alguém.';
  const names = [...(me ? ['Você'] : []), ...others.map((j) => nameOf(j.profiles))];
  const shown = names.slice(0, 2);
  const rest = names.length - shown.length;
  if (rest > 0) return `${shown.join(', ')} e mais ${rest} já entraram`;
  return names.length === 1 ? `${names[0]} já entrou` : `${names.join(' e ')} já entraram`;
}

export function MonthlyJoin({ monthly, userId, path }) {
  const joins = monthly.monthly_joins || [];
  const joined = joins.some((j) => j.user_id === userId);
  return (
    <div className="row" style={{ gap: '10px 16px' }}>
      {userId ? (
        <form action={toggleMonthly}>
          <input type="hidden" name="month" value={monthly.month} />
          <input type="hidden" name="joined" value={joined ? '1' : '0'} />
          <input type="hidden" name="path" value={path} />
          <SubmitButton pendingText="…" className="btn" aria-pressed={joined}>{joined ? 'Desistir' : 'Vou jogar'}</SubmitButton>
        </form>
      ) : (
        <Link href="/entrar" className="btn">Vou jogar</Link>
      )}
      <span className="muted small">{whoJoined(joins, userId)}</span>
    </div>
  );
}

/* eslint-disable @next/next/no-img-element */
export default function MonthlyBox({ monthly, userId }) {
  const g = monthly.games;
  const month = monthName(monthly.month);
  const [y, m] = monthly.month.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const started = dayKey() >= monthly.month;
  return (
    <div>
      <div className="top"><h2 className="h2">Jogo de {month}: {g.name}</h2></div>
      <Link href={`/jogo/${g.slug}`} aria-label={g.name}>
        {g.artwork_url ? <img src={g.artwork_url} alt="" className="wide-art" /> : <span className="wide-art" />}
      </Link>
      <p style={{ padding: '16px 0 14px', textWrap: 'pretty' }}>
        Todo mundo joga o mesmo {started ? 'este mês' : `em ${month}`} e comenta junto. Quem entrar e zerar até {last} de {month} leva a insígnia do mês, que não volta mais.
      </p>
      <MonthlyJoin monthly={monthly} userId={userId} path="/" />
    </div>
  );
}
