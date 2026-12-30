/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { getSession } from '@/lib/supabase/server';
import { homeLists } from '@/lib/igdb';
import { loadActivity, pickFeatured } from '@/lib/feed';
import { currentMonthly, isAdmin } from '@/lib/monthly';
import Cover from '@/components/Cover';
import Avatar from '@/components/Avatar';
import Stars from '@/components/Stars';
import Icon from '@/components/Icons';
import QuickLog from '@/components/QuickLog';
import CopyButton from '@/components/CopyButton';
import FollowButton from '@/components/FollowButton';
import ActivityItem from '@/components/ActivityItem';
import MonthlyBox from '@/components/MonthlyBox';
import { REVIEW_SELECT, withLast, LastWords, nameOf, commentsOf } from '@/components/ReviewCard';
import { PROFILE_FIELDS, formatDate, timeAgo, excerpt, plural, num } from '@/lib/format';

// ---------- A review que abre a página ----------
function Featured({ entry }) {
  const g = entry.games;
  const q = excerpt(entry.review, 230);
  const size = q.text.length > 150 ? 'l' : q.text.length > 95 ? 'm' : '';
  const url = `/review/${entry.id}`;
  return (
    <section className="ft" aria-label="Review em destaque">
      <div className="ft-text">
        <div style={{ display: 'grid', gap: 22 }}>
          <p className={`ft-quote ${size}`}><Link href={url}>{q.text}</Link></p>
          <div className="who">
            <Avatar profile={entry.profiles} size={44} />
            <p>
              <Link href={`/u/${entry.profiles.username}`}><b>{nameOf(entry.profiles)}</b></Link> <span className="muted">sobre</span> <Link href={`/jogo/${g.slug}`}><b>{g.name}</b></Link>
              <br /><Stars rating={entry.rating} size={17} /> <span className="muted small">{timeAgo(entry.updated_at)}</span>
            </p>
          </div>
        </div>
        <div className="ln" style={{ paddingTop: 18 }}>
          <LastWords entry={entry} />
          <Link href={url} className="lk"><Icon name="reply" size={18} />{commentsOf(entry) ? 'Entrar na conversa' : 'Responder'}</Link>
        </div>
      </div>
      <Link href={`/jogo/${g.slug}`} className="ft-art" aria-label={g.name}><img src={g.artwork_url} alt={`Arte de ${g.name}`} /></Link>
    </section>
  );
}

function Said({ entry, first }) {
  const g = entry.games;
  const n = commentsOf(entry);
  return (
    <article>
      <p className="quote"><Link href={`/review/${entry.id}`}>{excerpt(entry.review, first ? 170 : 130).text}</Link></p>
      <p className="small">
        <Link href={`/u/${entry.profiles.username}`}><b>{nameOf(entry.profiles)}</b></Link> <span className="muted">sobre</span> <Link href={`/jogo/${g.slug}`}><b>{g.name}</b></Link>
        <br /><Stars rating={entry.rating} />
      </p>
      <Link className="lk" href={`/review/${entry.id}`}><Icon name="reply" size={17} />{n ? plural(n, 'resposta', 'respostas') : 'Responder'}</Link>
    </article>
  );
}

export default async function Home() {
  const { supabase, user } = await getSession();

  const [lists, best, recent, follows, monthly, mine] = await Promise.all([
    homeLists().catch((e) => {
      console.error('homeLists:', e.message);
      return {};
    }),
    supabase.from('game_stats').select('*').gte('ratings_count', 1)
      .order('avg_stars', { ascending: false }).order('ratings_count', { ascending: false }).limit(4)
      .then((r) => r.data || []),
    withLast(supabase.from('game_entries').select(REVIEW_SELECT).not('review', 'is', null))
      .order('updated_at', { ascending: false }).limit(40).then((r) => {
        if (r.error) console.error('reviews:', r.error.message);
        return (r.data || []).filter((x) => x.games && x.profiles);
      }),
    user ? supabase.from('follows').select('follower_id, following_id').or(`follower_id.eq.${user.id},following_id.eq.${user.id}`).then((r) => r.data || []) : [],
    currentMonthly(supabase),
    user ? supabase.from('game_entries').select('game_id, status').eq('user_id', user.id).then((r) => r.data || []) : [],
  ]);

  const friendIds = follows.filter((f) => f.follower_id === user?.id).map((f) => f.following_id);
  const followsMe = new Set(follows.filter((f) => f.following_id === user?.id).map((f) => f.follower_id));
  const wanted = new Set(mine.filter((e) => e.status === 'quero').map((e) => e.game_id));

  const [activity, people, admin] = await Promise.all([
    loadActivity(supabase, friendIds, 5),
    user && !friendIds.length
      ? supabase.from('profiles').select(`${PROFILE_FIELDS}, bio`).neq('id', user.id).order('created_at', { ascending: false }).limit(4).then((r) => r.data || [])
      : [],
    user && !monthly ? isAdmin(supabase, user) : false,
  ]);

  const featured = pickFeatured([...recent], friendIds);
  const said = recent.filter((r) => r.id !== featured?.id && !r.has_spoiler).slice(0, 3);
  const today = activity.length > 0 && Date.now() - new Date(activity[0].at).getTime() < 86400000;
  const releases = (lists.lancamentos || []).slice(0, 6);
  const thisMonth = releases.length > 0 && releases.every((g) => g.release_date && Date.now() / 1000 - g.release_date < 31 * 86400);

  return (
    <main>
      {!user && (
        <section className="container pitch">
          <h1 className="display">Anota o que você jogou. Discute com quem jogou também.</h1>
          <p className="lead" style={{ maxWidth: '36em' }}>Dá nota, escreve o que achou, acha gente com o mesmo gosto e tira dúvida com quem já passou daquela fase.</p>
        </section>
      )}

      {featured && <Featured entry={featured} />}
      {!featured && user && (
        <section className="container pitch">
          <h1 className="display">Ninguém escreveu nada ainda.</h1>
          <p className="lead">Conta aí o que você jogou por último.</p>
          <div><QuickLog className="btn btn-solid">Anotar um jogo</QuickLog></div>
        </section>
      )}

      <div className="container">
        <section className="sec two">
          <div>
            {user && friendIds.length > 0 && (
              <>
                <div className="top"><h2 className="h2">{today ? 'Seus amigos, hoje' : 'Seus amigos'}</h2>{activity.length > 0 && <Link href="/amigos" className="muted small">Ver tudo</Link>}</div>
                {activity.length ? (
                  <ul>{activity.map((a) => <ActivityItem key={a.id} item={a} alsoWant={wanted.has(a.game_id)} canChat={followsMe.has(a.user_id)} />)}</ul>
                ) : (
                  <p className="empty">Eles ainda não anotaram nenhum jogo.</p>
                )}
              </>
            )}
            {user && !friendIds.length && (
              <>
                <div className="top"><h2 className="h2">Gente daqui</h2><Link href="/pessoas" className="muted small">Ver todo mundo</Link></div>
                {people.map((p) => (
                  <div key={p.id} className="act" style={{ gridTemplateColumns: '36px minmax(0, 1fr) auto' }}>
                    <Avatar profile={p} size={36} />
                    <p className="ellipsis"><Link href={`/u/${p.username}`}><b>{nameOf(p)}</b></Link><span className="muted small ellipsis" style={{ display: 'block' }}>{p.bio || `@${p.username}`}</span></p>
                    <FollowButton targetId={p.id} following={false} path="/" className="btn btn-small" />
                  </div>
                ))}
                <p className="empty">Segue alguém pra ver aqui o que a pessoa anda jogando. <CopyButton className="lk inline link">Copiar link pra chamar um amigo</CopyButton></p>
              </>
            )}
            {!user && (
              <>
                <div className="top"><h2 className="h2">Notas mais altas daqui</h2><Link href="/jogos?ordem=savepoint" className="muted small">Ver tudo</Link></div>
                <Ranking games={best} />
              </>
            )}
          </div>
          {monthly ? (
            <MonthlyBox monthly={monthly} userId={user?.id} />
          ) : user ? (
            <div>
              <div className="top"><h2 className="h2">Notas mais altas daqui</h2><Link href="/jogos?ordem=savepoint" className="muted small">Ver tudo</Link></div>
              <Ranking games={best} />
              {admin && <p className="empty">Ainda não tem jogo do mês. Abre a página de um jogo e toca em “Fazer deste o jogo do mês”. Só você vê isso.</p>}
            </div>
          ) : null}
        </section>

        {said.length > 0 && (
          <section className="sec">
            <div className="top"><h2 className="h2">O que andam dizendo</h2><Link href="/reviews" className="muted small">Mais reviews</Link></div>
            <div className="said">{said.map((r, i) => <Said key={r.id} entry={r} first={i === 0} />)}</div>
          </section>
        )}

        {releases.length > 0 && (
          <section className="sec">
            <div className="top"><h2 className="h2">{thisMonth ? 'Saiu este mês' : 'Saiu faz pouco'}</h2><Link href="/jogos?ordem=lancamentos" className="muted small">Ver lançamentos</Link></div>
            <div className="row6">
              {releases.map((g) => (
                <Link key={g.id} href={`/jogo/${g.slug}`} className="tile"><Cover game={g} alt={false} /><span><b className="clamp2">{g.name}</b><span className="muted">{formatDate(g.release_date)}</span></span></Link>
              ))}
            </div>
          </section>
        )}
        <footer className="foot">Dados dos jogos: IGDB</footer>
      </div>
    </main>
  );
}

function Ranking({ games }) {
  if (!games.length) return <p className="empty">Ninguém deu nota ainda.</p>;
  return games.map((g) => (
    <div key={g.id} className="rank">
      <Link href={`/jogo/${g.slug}`} tabIndex={-1} aria-hidden="true"><Cover game={g} width={42} alt={false} /></Link>
      <p><Link href={`/jogo/${g.slug}`}><b>{g.name}</b></Link><span className="muted small" style={{ display: 'block' }}>{plural(g.ratings_count, 'nota', 'notas')}</span></p>
      <span className="display" style={{ fontSize: 34 }}>{num(g.avg_stars)}</span>
    </div>
  ));
}
