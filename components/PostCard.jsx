/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import Avatar from './Avatar';
import Icon from './Icons';
import SubmitButton from './SubmitButton';
import { POST_TYPES, timeAgo, plural, excerpt, PROFILE_FIELDS } from '@/lib/format';
import { toggleVote } from '@/app/jogo/[slug]/comunidade/actions';

// "profiles!posts_user_id_fkey" diz ao banco QUAL ligação usar entre post e autor
export const POST_SELECT = `id, type, title, body, image_url, has_spoiler, spoiler_scope, best_reply_id, created_at, user_id, profiles!posts_user_id_fkey(${PROFILE_FIELDS}), post_votes(user_id), post_replies!post_replies_post_id_fkey(count), best:post_replies!posts_best_reply_fk(id, body, profiles(${PROFILE_FIELDS}))`;

const PLAYER = { zerado: 'já zerou', jogando: 'tá jogando', abandonado: 'largou o jogo', quero: 'quer jogar' };
export function PlayerBadge({ status }) {
  return PLAYER[status] ? <span className="muted small">{PLAYER[status]}</span> : null;
}

export default function PostCard({ post, slug, userId, authorStatus, path, full = false, extra = null }) {
  const p = post.profiles;
  const votes = post.post_votes?.length || 0;
  const voted = !!userId && post.post_votes?.some((v) => v.user_id === userId);
  const replies = post.post_replies?.[0]?.count || 0;
  const link = `/jogo/${slug}/comunidade/${post.id}`;
  const content = (
    <>
      {post.body && <p className="prose">{full ? post.body : excerpt(post.body, 320).text}</p>}
      {post.image_url && <img src={post.image_url} alt={`Imagem enviada por ${p.username}`} loading="lazy" className="post-img" style={full ? undefined : { maxHeight: 420, objectFit: 'cover' }} />}
    </>
  );
  return (
    <article className="post" style={full ? { borderTop: 0, paddingTop: 0 } : undefined}>
      <div className="who">
        <Avatar profile={p} size={36} />
        <p>
          <Link href={`/u/${p.username}`}><b>{p.display_name || p.username}</b></Link> <PlayerBadge status={authorStatus} />
          <br /><span className="muted small">{POST_TYPES[post.type]}, {timeAgo(post.created_at)}</span>
        </p>
      </div>
      {full ? <h1 className="h2" style={{ fontSize: 30 }}>{post.title}</h1> : <h2 className="h2" style={{ fontSize: 21 }}><Link href={link}>{post.title}</Link></h2>}
      {post.has_spoiler ? (
        <details className="sp">
          <summary>
            <Icon name="lock" size={18} />
            <span>Tem spoiler{post.spoiler_scope ? <> até: <b>{post.spoiler_scope}</b></> : ''}</span>
            <u>Ver mesmo assim</u>
          </summary>
          <div className="stack">{content}</div>
        </details>
      ) : (
        content
      )}
      {!full && post.best && (
        <div className="answer">
          <p className="small"><b>{post.best.profiles?.display_name || post.best.profiles?.username}</b> <span className="muted">resolveu</span></p>
          <p>{excerpt(post.best.body, 180).text}</p>
        </div>
      )}
      <div className="rv-acts">
        {userId ? (
          <form action={toggleVote}>
            <input type="hidden" name="post_id" value={post.id} />
            <input type="hidden" name="voted" value={voted ? '1' : '0'} />
            <input type="hidden" name="path" value={path} />
            <SubmitButton pendingText="…" className={`lk ${voted ? 'on' : ''}`} aria-pressed={voted}>{voted ? 'Me ajudou' : 'Ajudou'}{votes ? ` · ${votes}` : ''}</SubmitButton>
          </form>
        ) : (
          votes > 0 && <span className="lk">Ajudou {plural(votes, 'pessoa', 'pessoas')}</span>
        )}
        {!full && <Link href={link} className="lk"><Icon name="reply" size={17} />{replies ? plural(replies, 'resposta', 'respostas') : 'Responder'}</Link>}
        {extra}
      </div>
    </article>
  );
}
