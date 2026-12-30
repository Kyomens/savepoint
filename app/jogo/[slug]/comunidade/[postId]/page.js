import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSession } from '@/lib/supabase/server';
import { loadGame, authorStatuses } from '@/lib/games';
import Avatar from '@/components/Avatar';
import SubmitButton from '@/components/SubmitButton';
import PostCard, { POST_SELECT, PlayerBadge } from '@/components/PostCard';
import { timeAgo, plural, PROFILE_FIELDS } from '@/lib/format';
import { report } from '@/app/jogo/[slug]/actions';
import { addReply, deleteReply, deletePost, markBest } from '../actions';

export async function generateMetadata({ params }) {
  const { supabase } = await getSession();
  const { data } = await supabase.from('posts').select('title').eq('id', Number(params.postId)).maybeSingle();
  return { title: data?.title || 'Conversa' };
}

function ReportButton({ kind, id, path }) {
  return (
    <form action={report}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="target_id" value={id} />
      <input type="hidden" name="path" value={path} />
      <SubmitButton className="lk" pendingText="Enviando…">Denunciar</SubmitButton>
    </form>
  );
}

export default async function PostPage({ params }) {
  const { supabase, user } = await getSession();
  const game = await loadGame(supabase, params.slug);
  if (!game) notFound();
  const id = Number(params.postId);
  const { data: post } = await supabase.from('posts').select(POST_SELECT).eq('id', id).eq('game_id', game.id).maybeSingle();
  if (!post) notFound();
  const { data: replies } = await supabase.from('post_replies')
    .select(`id, body, created_at, user_id, profiles(${PROFILE_FIELDS})`).eq('post_id', id).order('created_at');
  const list = replies || [];
  const statuses = await authorStatuses(supabase, game.id, [post.user_id, ...list.map((r) => r.user_id)]);
  const listPath = `/jogo/${game.slug}/comunidade`;
  const path = `${listPath}/${id}`;
  const isAuthor = user?.id === post.user_id;
  const sorted = [...list].sort((a, b) => (b.id === post.best_reply_id) - (a.id === post.best_reply_id));

  return (
    <main className="container page narrow">
      <p className="muted" style={{ marginBottom: 24 }}><Link href={listPath} className="link">Conversa sobre {game.name}</Link></p>
      <PostCard post={post} slug={game.slug} userId={user?.id} authorStatus={statuses[post.user_id]} path={path} full
        extra={isAuthor ? (
          <form action={deletePost}>
            <input type="hidden" name="post_id" value={id} />
            <input type="hidden" name="slug" value={game.slug} />
            <SubmitButton className="lk" pendingText="Apagando…">Apagar meu post</SubmitButton>
          </form>
        ) : user ? <ReportButton kind="post" id={id} path={path} /> : null} />

      <section style={{ paddingTop: 32 }}>
        <h2 className="h2" style={{ paddingBottom: 16 }}>{list.length ? plural(list.length, 'resposta', 'respostas') : 'Ninguém respondeu ainda'}</h2>
        {sorted.map((r) => {
          const best = r.id === post.best_reply_id;
          return (
            <div key={r.id} className="ln" style={{ padding: '18px 0 6px' }}>
              <div className={best ? 'answer' : 'stack'} style={{ gap: 8 }}>
                <div className="who">
                  <Avatar profile={r.profiles} size={32} />
                  <p>
                    <Link href={`/u/${r.profiles.username}`}><b>{r.profiles.display_name || r.profiles.username}</b></Link> <PlayerBadge status={statuses[r.user_id]} />
                    <span className="muted small"> · {timeAgo(r.created_at)}{best ? ' · ' : ''}</span>{best && <b className="small">melhor resposta</b>}
                  </p>
                </div>
                <p className="prose">{r.body}</p>
              </div>
              <div className="rv-acts">
                {isAuthor && post.type === 'duvida' && (
                  <form action={markBest}>
                    <input type="hidden" name="post_id" value={id} />
                    <input type="hidden" name="reply_id" value={best ? '' : r.id} />
                    <input type="hidden" name="path" value={path} />
                    <input type="hidden" name="list_path" value={listPath} />
                    <SubmitButton className="lk" pendingText="…">{best ? 'Não resolveu' : 'Essa resolveu'}</SubmitButton>
                  </form>
                )}
                {user?.id === r.user_id && (
                  <form action={deleteReply}>
                    <input type="hidden" name="reply_id" value={r.id} />
                    <input type="hidden" name="path" value={path} />
                    <SubmitButton className="lk" pendingText="Apagando…">Apagar</SubmitButton>
                  </form>
                )}
                {user && user.id !== r.user_id && <ReportButton kind="reply" id={r.id} path={path} />}
              </div>
            </div>
          );
        })}
      </section>

      {user ? (
        <form action={addReply} className="stack ln" style={{ paddingTop: 24, marginTop: 12 }}>
          <input type="hidden" name="post_id" value={id} />
          <input type="hidden" name="path" value={path} />
          <label className="sr-only" htmlFor="resposta">Sua resposta</label>
          <textarea key={list.length} id="resposta" className="field" name="body" rows={4} maxLength={3000} required placeholder="Responde aí. Se tiver spoiler, avisa antes." />
          <div><SubmitButton pendingText="Enviando…">Responder</SubmitButton></div>
        </form>
      ) : (
        <p className="empty"><Link href="/entrar" className="link">Entra</Link> pra responder.</p>
      )}
    </main>
  );
}
