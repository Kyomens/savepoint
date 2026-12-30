import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSession } from '@/lib/supabase/server';
import { loadGame, authorStatuses } from '@/lib/games';
import Cover from '@/components/Cover';
import Avatar from '@/components/Avatar';
import FollowButton from '@/components/FollowButton';
import PostCard, { POST_SELECT } from '@/components/PostCard';
import NewPostForm from './NewPostForm';
import { PROFILE_FIELDS, plural } from '@/lib/format';

export async function generateMetadata({ params }) {
  return { title: `Conversa sobre ${decodeURIComponent(params.slug).replace(/-/g, ' ')}` };
}

const FILTERS = [
  ['tudo', 'Tudo'],
  ['duvida', 'Dúvidas'],
  ['foto', 'Fotos'],
  ['discussao', 'Discussões'],
  ['amizade', 'Fazer amigos'],
  ['sem', 'Sem resposta'],
];

export default async function ComunidadePage({ params, searchParams }) {
  const { supabase, user } = await getSession();
  const game = await loadGame(supabase, params.slug);
  if (!game) notFound();
  const filter = FILTERS.some(([id]) => id === searchParams?.tipo) ? searchParams.tipo : 'tudo';
  const base = `/jogo/${game.slug}/comunidade`;
  const path = filter === 'tudo' ? base : `${base}?tipo=${filter}`;

  let q = supabase.from('posts').select(POST_SELECT).eq('game_id', game.id).order('created_at', { ascending: false }).limit(50);
  if (filter === 'sem') q = q.eq('type', 'duvida').is('best_reply_id', null);
  else if (filter !== 'tudo') q = q.eq('type', filter);

  const [{ data: posts }, { count: members }, { data: playing }, { data: follows }] = await Promise.all([
    q,
    supabase.from('game_entries').select('id', { count: 'exact', head: true }).eq('game_id', game.id),
    supabase.from('game_entries').select(`user_id, profiles!game_entries_user_id_fkey(${PROFILE_FIELDS})`).eq('game_id', game.id)
      .eq('status', 'jogando').order('updated_at', { ascending: false }).limit(8),
    user ? supabase.from('follows').select('following_id').eq('follower_id', user.id) : { data: [] },
  ]);
  const statuses = await authorStatuses(supabase, game.id, (posts || []).map((p) => p.user_id));
  const followingSet = new Set((follows || []).map((f) => f.following_id));
  const people = (playing || []).filter((p) => p.user_id !== user?.id && p.profiles).slice(0, 5);
  let list = posts || [];
  if (filter === 'sem') list = list.filter((p) => !(p.post_replies?.[0]?.count > 0));

  return (
    <main className="container page">
      <div className="who" style={{ gap: 20, alignItems: 'flex-end', marginBottom: 32 }}>
        <Link href={`/jogo/${game.slug}`} aria-label={`Voltar para ${game.name}`}><Cover game={game} width={84} alt={false} /></Link>
        <div>
          <p className="muted"><Link href={`/jogo/${game.slug}`} className="link">{game.name}</Link>{members ? `, ${plural(members, 'pessoa anotou', 'pessoas anotaram')}` : ''}</p>
          <h1 className="display title">Dúvidas e conversa</h1>
        </div>
      </div>

      <div className="cols">
        <div style={{ minWidth: 0 }}>
          {user ? (
            <NewPostForm game={{ id: game.id, slug: game.slug }} />
          ) : (
            <p className="ln row" style={{ padding: '20px 0' }}><Link href="/entrar" className="btn btn-solid">Entrar</Link> pra perguntar, responder e mandar print.</p>
          )}
          <nav className="tabs" aria-label="Filtrar" style={{ marginTop: 20, marginBottom: 12 }}>
            {FILTERS.map(([id, label]) => (
              <Link key={id} href={id === 'tudo' ? base : `${base}?tipo=${id}`} scroll={false} className={`tab ${filter === id ? 'on' : ''}`}>{label}</Link>
            ))}
          </nav>
          {list.length === 0 && <p className="empty">{filter === 'tudo' ? 'Ninguém falou nada ainda. Começa você.' : 'Nada aqui por enquanto.'}</p>}
          {list.map((p) => <PostCard key={p.id} post={p} slug={game.slug} userId={user?.id} authorStatus={statuses[p.user_id]} path={path} />)}
        </div>

        <aside className="side">
          <div className="side-sec">
            <p><b>Jogando agora</b></p>
            {people.length === 0 ? (
              <p className="muted small">Ninguém marcou “Jogando” ainda.</p>
            ) : (
              people.map(({ profiles: m }) => (
                <div key={m.id} className="friend">
                  <Avatar profile={m} size={32} />
                  <span className="ellipsis"><Link href={`/u/${m.username}`}>{m.display_name || m.username}</Link></span>
                  {user && <FollowButton targetId={m.id} following={followingSet.has(m.id)} path={path} className="btn btn-small" />}
                </div>
              ))
            )}
          </div>
          <div className="side-sec">
            <p><b>Combinados</b></p>
            <ul className="muted small" style={{ display: 'grid', gap: 8 }}>
              <li>Spoiler, só marcando que é spoiler.</li>
              <li>Toda dúvida é bem-vinda, até a mais básica.</li>
              <li>Sem ofensa, golpe ou pirataria. Viu alguma, denuncia.</li>
            </ul>
          </div>
        </aside>
      </div>
    </main>
  );
}
