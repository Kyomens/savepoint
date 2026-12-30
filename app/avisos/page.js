import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSession } from '@/lib/supabase/server';
import Avatar from '@/components/Avatar';
import Icon from '@/components/Icons';
import FollowButton from '@/components/FollowButton';
import OpenChatButton from '@/components/OpenChatButton';
import { timeAgo, monthName, excerpt, pct, PROFILE_FIELDS } from '@/lib/format';
import MarkSeen from './MarkSeen';

export const metadata = { title: 'Avisos' };

const FINISHED = {
  quero: (g) => <>zerou {g}, que tá na sua lista</>,
  jogando: (g) => <>zerou {g}, que você tá jogando</>,
  zerado: (g) => <>também zerou {g}</>,
  abandonado: (g) => <>zerou {g}, que você largou</>,
};

export default async function AvisosPage() {
  const { supabase, user } = await getSession();
  if (!user) redirect('/entrar');
  const [{ data: list, error }, { data: state }, { data: follows }] = await Promise.all([
    supabase.rpc('my_notices', { lim: 60 }),
    supabase.from('notice_state').select('seen_at').eq('user_id', user.id).maybeSingle(),
    supabase.from('follows').select('follower_id, following_id').or(`follower_id.eq.${user.id},following_id.eq.${user.id}`),
  ]);
  if (error) console.error('my_notices:', error.message);
  const items = list || [];
  const [{ data: people }, { data: games }] = await Promise.all([
    supabase.from('profiles').select(PROFILE_FIELDS).in('id', [...new Set(items.map((n) => n.actor_id).filter(Boolean))]),
    supabase.from('games').select('id, slug, name').in('id', [...new Set(items.map((n) => n.game_id).filter(Boolean))]),
  ]);
  const person = new Map((people || []).map((p) => [p.id, p]));
  const game = new Map((games || []).map((g) => [g.id, g]));
  const iFollow = new Set((follows || []).filter((f) => f.follower_id === user.id).map((f) => f.following_id));
  const followsMe = new Set((follows || []).filter((f) => f.following_id === user.id).map((f) => f.follower_id));
  const seen = state?.seen_at ? new Date(state.seen_at).getTime() : Date.now() - 30 * 86400000;

  return (
    <main className="container page narrow">
      <MarkSeen />
      <h1 className="display title" style={{ marginBottom: 20 }}>Avisos</h1>
      {!items.length && (
        <p className="empty">Nada por aqui. Quando alguém responder uma review sua, te seguir ou zerar um jogo da sua lista, aparece aqui.</p>
      )}
      <ul>
        {items.map((n, i) => {
          const p = person.get(n.actor_id);
          const g = game.get(n.game_id);
          if (n.kind !== 'month' && !p) return null;
          if (n.kind !== 'follow' && !g) return null;
          const review = `/review/${n.entry_id}`;
          const post = g && `/jogo/${g.slug}/comunidade/${n.post_id}`;
          const gameLink = g && <Link href={`/jogo/${g.slug}`}><b>{g.name}</b></Link>;
          const quote = n.body && <>“{excerpt(n.body, 130).text}”</>;
          let text;
          let action = null;
          switch (n.kind) {
            case 'comment':
              text = <>respondeu sua review de {gameLink}: {quote}</>;
              action = <Link href={`${review}#responder`} className="lk"><Icon name="reply" size={17} />Responder</Link>;
              break;
            case 'thread':
              text = <>continuou a conversa sobre {gameLink}: {quote}</>;
              action = <Link href={`${review}#responder`} className="lk"><Icon name="reply" size={17} />Responder</Link>;
              break;
            case 'like':
              text = <>{n.others ? `e mais ${n.others} curtiram` : 'curtiu'} <Link href={review}>sua review de <b>{g.name}</b></Link></>;
              break;
            case 'follow':
              text = 'começou a seguir você';
              action = !iFollow.has(p.id) && <div style={{ marginTop: 10 }}><FollowButton targetId={p.id} following={false} path="/avisos" label="Seguir de volta" className="btn btn-small" /></div>;
              break;
            case 'reply':
              text = <>respondeu <Link href={post}>seu post em <b>{g.name}</b></Link>: {quote}</>;
              action = <Link href={`${post}#resposta`} className="lk"><Icon name="reply" size={17} />Responder</Link>;
              break;
            case 'finished':
              text = FINISHED[n.body] ? FINISHED[n.body](gameLink) : <>zerou {gameLink}, que você avaliou</>;
              break;
            case 'same':
              text = <>quer jogar {gameLink}. {n.body === 'jogando' ? 'Você já tá jogando.' : 'Você também.'}</>;
              action = followsMe.has(p.id) && <div style={{ marginTop: 10 }}><OpenChatButton username={p.username} className="btn btn-small" text={`Bora jogar ${g.name}?`}>Chamar pra jogar</OpenChatButton></div>;
              break;
            case 'platinum':
              text = <>platinou {gameLink}{n.body ? `, só ${pct(n.body)} conseguiram` : ''}</>;
              break;
            case 'month':
              text = <>O jogo de {monthName(n.body)} é {gameLink}. Bora?</>;
              break;
            default:
              return null;
          }
          return (
            <li key={i} className="notice">
              {p ? <Link href={`/u/${p.username}`} aria-label={p.display_name || p.username}><Avatar profile={p} size={44} /></Link> : <span className="notice-ic"><Icon name="cal" size={22} /></span>}
              <div>
                <p>{p && <><Link href={`/u/${p.username}`}><b>{p.display_name || p.username}</b></Link> </>}{text}</p>
                <p className="muted small">{timeAgo(n.at)}</p>
                {action}
              </div>
              {new Date(n.at).getTime() > seen ? <span className="dot" role="img" aria-label="novo" /> : <span />}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
