/* eslint-disable @next/next/no-img-element */
import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSession } from '@/lib/supabase/server';
import { getGameBySlug } from '@/lib/igdb';
import { translatedSummary } from '@/lib/translate';
import { currentMonthly, isAdmin } from '@/lib/monthly';
import Cover from '@/components/Cover';
import Avatar from '@/components/Avatar';
import Stars from '@/components/Stars';
import SubmitButton from '@/components/SubmitButton';
import ReviewCard, { REVIEW_SELECT, withLast, nameOf } from '@/components/ReviewCard';
import { MonthlyJoin } from '@/components/MonthlyBox';
import { setMonthlyGame } from '@/app/social-actions';
import { STATUS_SHORT, POST_TYPES, PROFILE_FIELDS, genrePt, longDate, timeAgo, num, plural, monthName, dayKey } from '@/lib/format';
import EntryForm from './EntryForm';
import MoreText from './MoreText';
import SteamPanel from './SteamPanel';

export async function generateMetadata({ params }) {
  const game = await getGameBySlug(params.slug).catch(() => null);
  if (!game) return { title: decodeURIComponent(params.slug).replace(/-/g, ' ') };
  const description = `Notas, reviews e conversa sobre ${game.name} no Savepoint.`;
  return { title: game.name, description, openGraph: { title: game.name, description, ...(game.artwork_url ? { images: [game.artwork_url] } : {}) } };
}

const NO_ONE = ['00000000-0000-0000-0000-000000000000'];
// nomes compridos usam letra menor para caber na arte
const titleSize = (n) => (n.length <= 10 ? '' : n.length <= 18 ? 'm' : n.length <= 32 ? 'l' : 'xl');

export default async function JogoPage({ params, searchParams }) {
  const game = await getGameBySlug(params.slug);
  if (!game) notFound();
  const { supabase, user } = await getSession();
  const tab = searchParams?.de === 'amigos' && user ? 'amigos' : 'todas';

  const [{ data: all }, { data: following }, { data: posts }, myEntry, summary, steam, monthly, admin] = await Promise.all([
    supabase.from('game_entries').select('user_id, status, rating').eq('game_id', game.id),
    user ? supabase.from('follows').select('following_id').eq('follower_id', user.id) : { data: [] },
    supabase.from('posts').select(`id, type, title, created_at, best_reply_id, profiles!posts_user_id_fkey(${PROFILE_FIELDS}), post_replies!post_replies_post_id_fkey(count)`)
      .eq('game_id', game.id).order('created_at', { ascending: false }).limit(4),
    user ? supabase.from('game_entries').select('*').eq('game_id', game.id).eq('user_id', user.id).maybeSingle().then((r) => r.data) : null,
    translatedSummary(game, 'pt-BR'),
    user ? supabase.from('linked_accounts').select('external_id').eq('user_id', user.id).eq('provider', 'steam').maybeSingle().then((r) => r.data?.external_id) : null,
    currentMonthly(supabase),
    isAdmin(supabase, user),
  ]);
  const entries = all || [];
  const friendIds = (following || []).map((f) => f.following_id);

  // Notas de quem usa o Savepoint
  const rated = entries.filter((e) => e.rating);
  const avg = rated.length ? rated.reduce((s, e) => s + e.rating, 0) / rated.length / 2 : null;
  const dist = Array.from({ length: 10 }, (_, i) => rated.filter((e) => e.rating === i + 1).length);
  const maxDist = Math.max(1, ...dist);
  const count = (s) => entries.filter((e) => e.status === s).length;
  const totals = [
    count('zerado') && plural(count('zerado'), 'pessoa zerou', 'pessoas zeraram'),
    count('jogando') && plural(count('jogando'), 'tá jogando', 'tão jogando'),
    count('quero') && plural(count('quero'), 'quer jogar', 'querem jogar'),
    count('abandonado') && plural(count('abandonado'), 'largou', 'largaram'),
  ].filter(Boolean);

  // Reviews: todas (padrão) ou só dos amigos
  let reviewsQuery = withLast(supabase.from('game_entries').select(REVIEW_SELECT).eq('game_id', game.id).not('review', 'is', null))
    .order('updated_at', { ascending: false }).limit(30);
  if (tab === 'amigos') reviewsQuery = reviewsQuery.in('user_id', friendIds.length ? friendIds : NO_ONE);
  const [{ data: reviews, error: reviewsError }, { data: friendEntries }] = await Promise.all([
    reviewsQuery,
    friendIds.length
      ? supabase.from('game_entries').select(`user_id, status, rating, review, profiles!game_entries_user_id_fkey(${PROFILE_FIELDS})`)
          .eq('game_id', game.id).in('user_id', friendIds).order('rating', { ascending: false, nullsFirst: false }).limit(12)
      : { data: [] },
  ]);
  if (reviewsError) console.error('reviews:', reviewsError.message);
  const friendReviews = (friendEntries || []).filter((f) => f.review).length;

  const path = `/jogo/${game.slug}`;
  const future = game.release_date && game.release_date * 1000 > Date.now();
  const release = game.release_date ? `${future ? 'Sai em ' : ''}${longDate(game.release_date, true)}` : game.release_year;
  const isMonthly = monthly?.games?.id === game.id;

  return (
    <main>
      <div className="art">
        {game.artwork_url && <img src={game.artwork_url} alt="" />}
        <div className="container"><h1 className={`display ${titleSize(game.name)}`}>{game.name}</h1></div>
      </div>

      <div className="container gg">
        <div className="facts">
          <Cover game={game} />
          <p className="small">
            {game.developer && <><b>{game.developer}</b><br /></>}
            <span className="muted">
              {[release, (game.genres || []).slice(0, 3).map(genrePt).join(', '), (game.platforms || []).slice(0, 6).join(', ')].filter(Boolean).map((t) => <span key={t} style={{ display: 'block' }}>{t}</span>)}
            </span>
          </p>
        </div>

        <div style={{ minWidth: 0 }}>
          {summary.text && <MoreText text={summary.text} />}
          <div className="score">
            {avg && <p><span className="display n1">{num(avg)}</span><span className="muted small">{plural(rated.length, 'pessoa daqui', 'pessoas daqui')}</span></p>}
            {rated.length > 1 && (
              <div className="bars" role="img" aria-label={`Notas: ${dist.map((n, i) => (n ? `${n} de ${num((i + 1) / 2)}` : '')).filter(Boolean).join(', ')}`}>
                {dist.map((n, i) => <i key={i} style={{ height: `${Math.max(3, (n / maxDist) * 100)}%` }} />)}
              </div>
            )}
            {game.critic_score ? <p><span className="display n2">{Math.round(game.critic_score)}</span><span className="muted small">crítica</span></p> : null}
          </div>
          <p className="muted small">{[...(avg ? [] : ['Ninguém daqui deu nota ainda']), ...totals].join(', ')}</p>

          <section style={{ paddingTop: 40 }}>
            <div className="top" style={{ alignItems: 'center', paddingBottom: 6 }}>
              <h2 className="h2">Reviews</h2>
              {user && friendIds.length > 0 && (
                <nav className="tabs" aria-label="De quem">
                  <Link href={path} scroll={false} className={`tab ${tab === 'todas' ? 'on' : ''}`}>Todas</Link>
                  <Link href={`${path}?de=amigos`} scroll={false} className={`tab ${tab === 'amigos' ? 'on' : ''}`}>Só amigos{friendReviews ? ` (${friendReviews})` : ''}</Link>
                </nav>
              )}
            </div>
            {(reviews || []).length === 0 ? (
              <p className="empty">{tab === 'amigos' ? 'Nenhum amigo escreveu sobre este jogo ainda.' : 'Ninguém escreveu sobre este jogo ainda. A primeira review pode ser a sua.'}</p>
            ) : (
              reviews.map((r) => <ReviewCard key={r.id} entry={r} userId={user?.id} showGame={false} path={path} />)
            )}
          </section>

          <section style={{ paddingTop: 48 }}>
            <div className="top"><h2 className="h2">Dúvidas e conversa</h2><Link href={`${path}/comunidade`} className="muted small">{posts?.length ? 'Ver tudo e perguntar' : 'Perguntar algo'}</Link></div>
            {(posts || []).map((p) => {
              const n = p.post_replies?.[0]?.count || 0;
              return (
                <Link key={p.id} href={`${path}/comunidade/${p.id}`} className="ask">
                  <b>{p.title}</b>
                  <span className="muted small">{p.best_reply_id ? 'resolvido' : n ? plural(n, 'resposta', 'respostas') : 'sem resposta'}</span>
                  <span className="muted small">{nameOf(p.profiles)}, {timeAgo(p.created_at)}{p.type !== 'discussao' ? ` · ${POST_TYPES[p.type]}` : ''}</span>
                </Link>
              );
            })}
            {!posts?.length && <p className="empty">Travou em alguma parte? Quer alguém pra jogar junto? Abre a conversa.</p>}
          </section>
        </div>

        <aside className="side" aria-label="Seu registro" id="registro">
          <EntryForm game={{ id: game.id, slug: game.slug, name: game.name }} entry={myEntry} loggedIn={!!user} />
          {user && (
            <Suspense fallback={steam ? <div className="side-sec"><p className="muted small">Olhando sua Steam…</p></div> : null}>
              <SteamPanel userId={user.id} steamId={steam} game={{ id: game.id, slug: game.slug }} />
            </Suspense>
          )}
          {isMonthly && (
            <div className="side-sec">
              <p><b>Jogo de {monthName(monthly.month)}</b></p>
              <MonthlyJoin monthly={monthly} userId={user?.id} path={path} />
            </div>
          )}
          {friendEntries?.length > 0 && (
            <div className="side-sec">
              <p><b>Amigos que jogaram</b></p>
              {friendEntries.map((f) => (
                <Link key={f.user_id} href={`/u/${f.profiles.username}`} className="friend">
                  <Avatar profile={f.profiles} size={28} />
                  <span className="ellipsis">{nameOf(f.profiles)}</span>
                  {f.rating ? <Stars rating={f.rating} size={14} /> : <em className="muted small" style={{ fontStyle: 'normal' }}>{STATUS_SHORT[f.status] || ''}</em>}
                </Link>
              ))}
            </div>
          )}
          {admin && <AdminMonthly game={game} monthly={monthly} path={path} />}
        </aside>
      </div>
      <footer className="container"><p className="foot">Dados dos jogos: IGDB{summary.text && summary.translated ? '. Descrição traduzida automaticamente.' : ''}</p></footer>
    </main>
  );
}

// Só aparece para quem cuida do site
function AdminMonthly({ game, monthly, path }) {
  const [y, m, d] = dayKey().split('-').map(Number);
  // na última semana do mês, escolhe-se o próximo
  const target = new Date(Date.UTC(y, m - 1 + (d > new Date(Date.UTC(y, m, 0)).getUTCDate() - 7 ? 1 : 0), 1)).toISOString().slice(0, 10);
  const month = monthly?.games?.id === game.id ? monthly.month : target;
  const isIt = monthly?.games?.id === game.id;
  return (
    <form action={setMonthlyGame} className="side-sec">
      <input type="hidden" name="month" value={month} />
      <input type="hidden" name="game_id" value={game.id} />
      <input type="hidden" name="path" value={path} />
      {isIt && <input type="hidden" name="remove" value="1" />}
      <SubmitButton className="btn">{isIt ? `Tirar do jogo de ${monthName(month)}` : 'Fazer deste o jogo do mês'}</SubmitButton>
      <p className="muted small">{isIt ? 'Quem já entrou sai da lista.' : `Vale para ${monthName(month)}${monthly && monthly.month === month ? `, no lugar de ${monthly.games.name} (a lista de quem entrou zera)` : ''}.`} Só você vê este botão.</p>
    </form>
  );
}
