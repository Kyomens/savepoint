import Link from 'next/link';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { getSession } from '@/lib/supabase/server';
import Avatar from '@/components/Avatar';
import Cover from '@/components/Cover';
import Stars from '@/components/Stars';
import Icon from '@/components/Icons';
import GameTile from '@/components/GameTile';
import FollowButton from '@/components/FollowButton';
import OpenChatButton from '@/components/OpenChatButton';
import ShareButton from '@/components/ShareButton';
import ReviewCard, { REVIEW_SELECT, withLast } from '@/components/ReviewCard';
import SteamImport from '@/components/SteamImport';
import { compatibility, STATUS_ORDER, MONTHS, bannerStyle, themeProps, spotifyEmbed, dayKey, monthName, excerpt, pct, plural, formatDate } from '@/lib/format';
import { earnedBadges, bestBadges, nextBadges, loadStats } from '@/lib/badges';

const loadPerson = cache(async (username) => {
  const session = await getSession();
  const { data } = await session.supabase.from('profiles').select('*').eq('username', decodeURIComponent(username).toLowerCase()).maybeSingle();
  return { ...session, person: data };
});

export async function generateMetadata({ params }) {
  const { person } = await loadPerson(params.username);
  if (!person) return { title: params.username };
  const title = person.display_name || person.username;
  const description = person.bio || `O diário de jogos de ${title} no Savepoint.`;
  const images = [{ url: `/api/cartao/perfil/${person.username}?formato=link`, width: 1200, height: 630 }];
  return { title, description, openGraph: { title, description, images }, twitter: { card: 'summary_large_image', images: images.map((i) => i.url) } };
}

// 'sem' = jogos com nota ou review, mas sem status escolhido
const SECTIONS = [...STATUS_ORDER, ['sem', 'Só avaliados']];
const TABS = [['geral', 'Geral'], ['diario', 'Diário'], ...SECTIONS, ['reviews', 'Reviews']];

// Quanto mais rara a platina, maior a capa na estante
function shelfWidth(rarity) {
  if (rarity == null) return 120;
  const r = Number(rarity);
  return r <= 1 ? 220 : r <= 3 ? 186 : r <= 5 ? 168 : r <= 10 ? 150 : r <= 20 ? 128 : 112;
}

export default async function PerfilPage({ params, searchParams }) {
  const { supabase, user, person } = await loadPerson(params.username);
  if (!person) notFound();
  const isMe = user?.id === person.id;
  const tab = TABS.some(([id]) => id === searchParams?.aba) ? searchParams.aba : 'geral';
  const path = `/u/${person.username}`;
  const favIds = (person.top_games || []).slice(0, 3);

  const [{ data: entries }, { count: followers }, { count: followingCount }, relation, favGames, stats, { data: platRows }, { data: progress }, { data: feats }, steamLinked] = await Promise.all([
    supabase.from('game_entries').select('id, status, rating, review, has_spoiler, updated_at, status_at, finished_at, game_id, games(slug, name, cover_url, artwork_url)')
      .eq('user_id', person.id).order('updated_at', { ascending: false }).limit(1000),
    supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', person.id),
    supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', person.id),
    user && !isMe
      ? supabase.from('follows').select('follower_id, following_id')
          .or(`and(follower_id.eq.${user.id},following_id.eq.${person.id}),and(follower_id.eq.${person.id},following_id.eq.${user.id})`)
          .then((r) => ({
            iFollow: (r.data || []).some((f) => f.follower_id === user.id),
            followsMe: (r.data || []).some((f) => f.follower_id === person.id),
          }))
      : { iFollow: false, followsMe: false },
    favIds.length
      ? supabase.from('games').select('id, slug, name, cover_url, artwork_url').in('id', favIds)
          .then((r) => favIds.map((id) => (r.data || []).find((g) => g.id === id)).filter(Boolean))
      : [],
    loadStats(supabase, person.id),
    supabase.from('platinums').select('game_id, rarity, earned_at, verified_at, games(slug, name, cover_url)').eq('user_id', person.id),
    supabase.from('steam_progress').select('game_id, minutes, done, total, games(slug, name, cover_url)').eq('user_id', person.id),
    supabase.rpc('user_feats', { uid: person.id }),
    isMe ? supabase.from('linked_accounts').select('provider').eq('user_id', person.id).eq('provider', 'steam').maybeSingle().then((r) => !!r.data) : false,
  ]);

  const all = (entries || []).filter((e) => e.games);
  const plats = (platRows || []).filter((p) => p.games).sort((a, b) => (a.rarity ?? 999) - (b.rarity ?? 999));
  const platIds = new Set(plats.map((p) => p.game_id));
  const hours = new Map((progress || []).map((p) => [p.game_id, Math.round(p.minutes / 60)]));
  const almost = isMe ? (progress || []).filter((p) => p.games && p.total >= 5 && p.done < p.total && p.done / p.total >= 0.5)
    .sort((a, b) => b.done / b.total - a.done / a.total).slice(0, 3) : [];
  const byStatus = Object.fromEntries(SECTIONS.map(([id]) => [id, all.filter((e) => (e.status || 'sem') === id)]));
  const year = dayKey().slice(0, 4);
  const thisYear = byStatus.zerado.filter((e) => e.finished_at?.startsWith(year)).length;
  const reviewCount = all.filter((e) => e.review).length;
  const mutual = relation.iFollow && relation.followsMe;
  const name = person.display_name || person.username;
  const first = name.split(' ')[0];

  // Sem capa escolhida, usa a arte do favorito ou do jogo com a maior nota
  const banner = person.banner_url || favGames.find((g) => g.artwork_url)?.artwork_url
    || [...all].filter((e) => e.rating && e.games.artwork_url).sort((a, b) => b.rating - a.rating)[0]?.games.artwork_url;

  // Diário: um dia para cada jogo (o dia em que zerou, ou em que anotou)
  const diary = all.filter((e) => e.status !== 'quero')
    .map((e) => ({ ...e, day: e.status === 'zerado' && e.finished_at ? e.finished_at : dayKey(e.status_at || e.updated_at) }))
    .sort((a, b) => b.day.localeCompare(a.day));
  const months = [];
  for (const e of diary) {
    const key = e.day.slice(0, 7);
    if (months[months.length - 1]?.key !== key) months.push({ key, list: [] });
    months[months.length - 1].list.push(e);
  }
  const monthTitle = (key) => {
    const m = MONTHS[Number(key.slice(5, 7)) - 1];
    return `${m[0].toUpperCase()}${m.slice(1)}${key.startsWith(year) ? '' : ` de ${key.slice(0, 4)}`}`;
  };

  // Trilha sonora (recompensa de platina)
  const embed = person.soundtrack_url && platIds.has(person.soundtrack_game_id) ? spotifyEmbed(person.soundtrack_url) : null;
  const soundGame = plats.find((p) => p.game_id === person.soundtrack_game_id)?.games;

  // Gosto em comum e recomendações (só quando você vê o perfil de outra pessoa)
  let compat = null;
  let recs = [];
  if (user && !isMe) {
    const { data: mine } = await supabase.from('game_entries').select('game_id, rating').eq('user_id', user.id).limit(1000);
    compat = compatibility(mine || [], all);
    const mineIds = new Set((mine || []).map((e) => e.game_id));
    recs = all.filter((e) => e.rating >= 9 && !mineIds.has(e.game_id)).slice(0, 6);
  }

  // Feitos: histórias primeiro, insígnias depois
  const f = feats || {};
  const link = (g) => <Link href={`/jogo/${g.slug}`}>{g.name}</Link>;
  const list = [
    ...(f.months || []).map((m) => ({ icon: 'cal', title: <>Jogo do mês de {monthName(m.month)}</>, text: <>{m.name}, com {plural(m.n, 'pessoa', 'pessoas')} no total</> })),
    ...(f.first || []).map((g) => ({ icon: 'flag', title: <>Primeiro a avaliar {link(g)}</>, text: `antes de ${plural(g.n, 'outra pessoa daqui', 'outras pessoas daqui')}` })),
    ...(f.pulled || []).map((g) => ({ icon: 'people', title: <>{plural(g.n, 'amigo foi', 'amigos foram')} atrás de {link(g)}</>, text: `${(g.who || []).join(', ')}${g.n > 3 ? ` e mais ${g.n - 3}` : ''}, depois da nota de ${first}` })),
    ...(f.launch || []).map((g) => ({ icon: 'pen', title: <>Zerou {link(g)} na semana em que saiu</>, text: formatDate(g.finished_at) })),
    ...bestBadges(earnedBadges(stats)).map((b) => ({ icon: b.icon, title: b.name, text: b.desc })),
  ];
  const next = isMe ? nextBadges(stats, 2) : [];

  let content;
  if (tab === 'reviews') {
    const { data: reviews } = await withLast(supabase.from('game_entries').select(REVIEW_SELECT).eq('user_id', person.id).not('review', 'is', null))
      .order('updated_at', { ascending: false }).limit(50);
    content = (reviews || []).length
      ? <div className="narrow" style={{ paddingTop: 12 }}>{reviews.map((r) => <ReviewCard key={r.id} entry={r} userId={user?.id} path={`${path}?aba=reviews`} />)}</div>
      : <p className="empty" style={{ marginTop: 24 }}>{isMe ? 'Você ainda não escreveu nada.' : `${first} ainda não escreveu nada.`}</p>;
  } else if (tab === 'diario') {
    content = months.length ? months.map((m) => (
      <section key={m.key} style={{ paddingTop: 40 }}>
        <div className="top"><h2 className="h2">{monthTitle(m.key)}</h2><span className="muted small">{plural(m.list.length, 'jogo', 'jogos')}</span></div>
        <Diary list={m.list} hours={hours} plats={platIds} />
      </section>
    )) : <p className="empty" style={{ marginTop: 24 }}>O diário está em branco.</p>;
  } else if (tab !== 'geral') {
    content = byStatus[tab].length
      ? <div className="covers" style={{ paddingTop: 28 }}>{byStatus[tab].map((e) => <GameTile key={e.id} entry={e} platinum={platIds.has(e.game_id)} />)}</div>
      : <p className="empty" style={{ marginTop: 24 }}>Nada por aqui ainda.</p>;
  } else {
    content = (
      <>
        {(plats.length > 0 || isMe) && (
          <section className="sec" style={{ paddingTop: 48 }}>
            <div className="top"><h2 className="h2">Estante de platinas</h2>{plats.length > 1 && <span className="muted small">Quanto mais rara, maior</span>}</div>
            {plats.length > 0 ? (
              <div className="scroll" tabIndex={0} aria-label="Platinas, da mais rara para a mais comum">
                <div style={{ width: 'max-content', minWidth: '100%' }}>
                  <div className="shelf">
                    {plats.map((p) => <Link key={p.game_id} href={`/jogo/${p.games.slug}`} style={{ '--w': `${shelfWidth(p.rarity)}px` }}><Cover game={p.games} /></Link>)}
                  </div>
                  <div className="shelf-names">
                    {plats.map((p) => (
                      <p key={p.game_id} style={{ '--w': `${shelfWidth(p.rarity)}px` }}>
                        <b className="clamp2">{p.games.name}</b>
                        {p.rarity != null && <span title="Quantos jogadores têm a conquista mais difícil do jogo, segundo a Steam">{pct(p.rarity)} têm<br /></span>}
                        <span className="muted">{formatDate(p.earned_at || p.verified_at, { year: true }).replace(/^\d+ /, '')}</span>
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
            {almost.length > 0 && (
              <div style={{ paddingTop: plats.length ? 28 : 0 }}>
                <p style={{ paddingBottom: 12 }}>{plats.length ? <b>Quase platina</b> : 'Vazia por enquanto. Estas são as que estão mais perto:'} <span className="muted small">{plats.length ? 'só você vê' : ''}</span></p>
                {almost.map((p) => (
                  <div key={p.game_id} className="act">
                    <Link href={`/jogo/${p.games.slug}`} tabIndex={-1} aria-hidden="true"><Cover game={p.games} width={36} alt={false} /></Link>
                    <div style={{ display: 'grid', gap: 8 }}>
                      <p><Link href={`/jogo/${p.games.slug}`}><b>{p.games.name}</b></Link> <span className="muted small">{p.total - p.done === 1 ? 'falta 1 conquista' : `faltam ${p.total - p.done} conquistas`}</span></p>
                      <div className="bar"><span style={{ width: `${(p.done / p.total) * 100}%` }} /></div>
                    </div>
                    <span className="muted small" style={{ textAlign: 'right' }}>{p.done}/{p.total}</span>
                  </div>
                ))}
              </div>
            )}
            {isMe && <SteamImport linked={steamLinked} empty={!plats.length && !almost.length} />}
          </section>
        )}

        {embed && (
          <section className="sec">
            <div className="top"><h2 className="h2">Trilha de {soundGame?.name}</h2><span className="muted small">Só quem platinou pode pôr</span></div>
            <iframe title={`Trilha sonora de ${soundGame?.name}`} src={embed} width="100%" height="152" style={{ border: 0, borderRadius: 12 }} loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" />
          </section>
        )}

        <section className="sec">
          <div className="top"><h2 className="h2">{months.length ? monthTitle(months[0].key) : 'Diário'}</h2>{diary.length > 0 && <Link href={`${path}?aba=diario`} className="muted small">Diário completo</Link>}</div>
          {months.length ? <Diary list={months[0].list.slice(0, 6)} hours={hours} plats={platIds} /> : (
            <p className="empty">{isMe ? 'Você ainda não anotou nenhum jogo. Toca em “Anotar jogo” ali em cima.' : `${first} ainda não anotou nenhum jogo.`}</p>
          )}
        </section>

        {(list.length > 0 || next.length > 0) && (
          <section className="sec">
            <div className="top"><h2 className="h2">Feitos</h2></div>
            <ul className="feats">
              {list.map((x, i) => <li key={i}><Icon name={x.icon} size={24} /><p><b>{x.title}</b><br /><span className="muted small">{x.text}</span></p></li>)}
            </ul>
            {next.length > 0 && (
              <p className="empty">
                {next.map((b) => `${b.left === 1 ? 'Falta' : 'Faltam'} ${plural(b.left, ...b.todo)} pra ${b.name}${b.gives ? ` (libera ${b.gives})` : ''}.`).join(' ')}
              </p>
            )}
          </section>
        )}

        {user && !isMe && (
          <section className="sec two">
            <div>
              <div className="top"><h2 className="h2">{first} adorou e você não jogou</h2></div>
              {recs.length ? (
                <div className="row6" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
                  {recs.slice(0, 3).map((r) => <Link key={r.id} href={`/jogo/${r.games.slug}`} className="tile"><Cover game={r.games} alt={false} /><b className="clamp2">{r.games.name}</b><Stars rating={r.rating} size={14} /></Link>)}
                </div>
              ) : <p className="empty">Nada por enquanto. Ou vocês jogam as mesmas coisas, ou {first} é difícil de agradar.</p>}
            </div>
            <div>
              <div className="top"><h2 className="h2">Gosto em comum</h2></div>
              {compat?.score != null ? (
                <p><span className="display" style={{ fontSize: 96, display: 'block' }}>{compat.score}%</span><span className="muted">pelas notas de {compat.common} jogos que vocês dois avaliaram</span></p>
              ) : (
                <p className="empty">Precisa de pelo menos 3 jogos que vocês dois avaliaram. {compat?.common ? `Por enquanto: ${compat.common}.` : ''}</p>
              )}
            </div>
          </section>
        )}
      </>
    );
  }

  return (
    <main className="themed" {...themeProps(person.profile_theme)}>
      <div className="banner" style={bannerStyle(banner, person.banner_pos)} />
      <div className="container" style={{ paddingBottom: 96 }}>
        <section className="id">
          <div className="id-who">
            <div className="row" style={{ gap: 20, alignItems: 'flex-end' }}>
              <span className="id-ring"><Avatar profile={person} size={104} frame={person.avatar_frame} /></span>
              <div style={{ minWidth: 0 }}>
                <h1 className={`display id-name ${name.length > 14 ? 'l' : ''}`}>{name}</h1>
                <p className="muted">@{person.username}{relation.followsMe ? ', segue você' : ''}</p>
              </div>
            </div>
            {person.bio && <p className="lead" style={{ maxWidth: '34em', whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{person.bio}</p>}
            <p className="muted">
              <Num n={all.length} /> {all.length === 1 ? 'jogo' : 'jogos'}, <Num n={thisYear} /> {thisYear === 1 ? 'zerado' : 'zerados'} em {year}, <Num n={reviewCount} /> {reviewCount === 1 ? 'review' : 'reviews'}, <Num n={followers || 0} /> {followers === 1 ? 'seguidor' : 'seguidores'}, segue <Num n={followingCount || 0} />
            </p>
            <div className="row">
              {isMe ? (
                <Link href="/editar-perfil" className="btn">Editar perfil</Link>
              ) : user ? (
                <FollowButton targetId={person.id} following={relation.iFollow} path={path} label={relation.followsMe ? 'Seguir de volta' : 'Seguir'} />
              ) : (
                <Link href="/entrar" className="btn btn-solid">Seguir</Link>
              )}
              {mutual && <OpenChatButton username={person.username} />}
              <ShareButton className="btn" icon={false} path={path} image={`/api/cartao/perfil/${person.username}`} fileName={`savepoint-${person.username}.png`} text={isMe ? 'Meu diário de jogos no Savepoint:' : `O diário de jogos de ${name} no Savepoint:`} />
            </div>
            {relation.iFollow && !relation.followsMe && <p className="muted small">Quando {first} te seguir de volta, dá pra trocar mensagem.</p>}
          </div>
          {favGames.length > 0 ? (
            <div className="favs" aria-label="Favoritos">
              {favGames.map((g) => <Link key={g.id} href={`/jogo/${g.slug}`} title={g.name}><Cover game={g} /></Link>)}
            </div>
          ) : isMe ? (
            <p className="muted small" style={{ paddingTop: 28 }}><Link href="/editar-perfil#favoritos" className="link">Escolhe seus 3 favoritos</Link> pra aparecer aqui.</p>
          ) : <span />}
        </section>

        <nav className="tabs" aria-label="Partes do perfil" style={{ marginTop: 40, borderBottom: '1px solid var(--line)' }}>
          {TABS.filter(([id]) => !SECTIONS.some(([s]) => s === id) || byStatus[id].length).map(([id, label]) => {
            const n = id === 'reviews' ? reviewCount : byStatus[id]?.length;
            return <Link key={id} href={id === 'geral' ? path : `${path}?aba=${id}`} scroll={false} className={`tab ${tab === id ? 'on' : ''}`}>{label}{n ? <small>{n}</small> : null}</Link>;
          })}
        </nav>
        {content}
      </div>
    </main>
  );
}

const Num = ({ n }) => <b style={{ color: 'var(--text)' }}>{n}</b>;

function Diary({ list, hours, plats }) {
  return (
    <ul>
      {list.map((e) => (
        <li key={e.id} className="day">
          <span className="display num">{Number(e.day.slice(8))}</span>
          <Cover game={e.games} width={44} alt={false} />
          <span style={{ minWidth: 0 }}><Link href={`/jogo/${e.games.slug}`}><b>{e.games.name}</b></Link></span>
          {e.rating ? <Stars rating={e.rating} /> : <span className="muted small">{{ jogando: 'jogando', zerado: 'zerou', abandonado: 'largou' }[e.status] || ''}</span>}
          <span className="ex">
            {e.review ? <Link href={`/review/${e.id}`}>{e.has_spoiler ? 'Escreveu, mas tem spoiler.' : excerpt(e.review, 90).text}</Link> : plats.has(e.game_id) ? 'Platinou.' : e.rating && e.status === 'abandonado' ? 'Largou.' : ''}
          </span>
          <span className="hrs muted small" style={{ textAlign: 'right' }}>{hours.get(e.game_id) ? `${hours.get(e.game_id)} h` : ''}</span>
        </li>
      ))}
    </ul>
  );
}
