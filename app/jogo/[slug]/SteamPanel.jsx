import Link from 'next/link';
import Icon from '@/components/Icons';
import SubmitButton from '@/components/SubmitButton';
import { igdb } from '@/lib/igdb';
import { syncSteamGame } from '@/lib/steam';
import { longDate, pct } from '@/lib/format';
import { refreshSteam } from './actions';

// Conquistas e horas deste jogo, direto da Steam da pessoa
export default async function SteamPanel({ userId, steamId, game }) {
  if (!steamId) {
    return (
      <div className="side-sec">
        <p className="muted small"><Link href="/configuracoes" className="link">Liga sua Steam</Link> e as conquistas, as horas e as platinas aparecem sozinhas.</p>
      </div>
    );
  }
  let s = null;
  try {
    s = await syncSteamGame(userId, steamId, game.id, igdb);
  } catch (e) {
    console.error('steam:', e.message);
    return <div className="side-sec"><p className="muted small">A Steam não respondeu agora.</p></div>;
  }
  if (!s || s.none || s.off) return null;
  if (s.private) return <div className="side-sec"><p className="muted small">Sua Steam está com os detalhes de jogo privados. Deixa público lá e as conquistas aparecem aqui.</p></div>;

  const hours = Math.round(s.minutes / 60);
  const left = s.total - s.done;
  const rarity = s.platinum?.rarity ?? s.rarity;
  if (!s.total && !hours && !s.platinum) return null;
  return (
    <div className="side-sec" style={{ gap: 10 }}>
      {(s.total > 0 || s.platinum) && (
        <>
          <p style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Icon name="cup" /><b>{s.platinum ? 'Platinado' : `${s.done} de ${s.total} conquistas`}</b></p>
          {s.platinum ? (
            <p className="muted small">{s.platinum.earned_at ? `Em ${longDate(s.platinum.earned_at)}. ` : ''}{rarity != null ? `Só ${pct(rarity)} têm a conquista mais difícil. ` : ''}Tá na estante do seu perfil.</p>
          ) : (
            <>
              <div className="bar"><span style={{ width: `${(s.done / s.total) * 100}%` }} /></div>
              {left > 0 && <p className="muted small">{left === 1 ? 'Falta 1' : `Faltam ${left}`} pra platina{rarity != null ? `. A mais difícil, só ${pct(rarity)} têm.` : '.'}</p>}
            </>
          )}
        </>
      )}
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="muted small">{hours > 0 ? `${hours} h na Steam` : 'Direto da sua Steam'}</span>
        <form action={refreshSteam}>
          <input type="hidden" name="game_id" value={game.id} />
          <input type="hidden" name="slug" value={game.slug} />
          <SubmitButton className="lk" style={{ fontSize: 14 }} pendingText="Olhando…">Atualizar</SubmitButton>
        </form>
      </div>
    </div>
  );
}
