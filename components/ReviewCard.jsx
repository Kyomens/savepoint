import Link from 'next/link';
import Avatar from './Avatar';
import Cover from './Cover';
import Stars from './Stars';
import Icon from './Icons';
import ShareButton from './ShareButton';
import SubmitButton from './SubmitButton';
import { timeAgo, plural, excerpt, PROFILE_FIELDS } from '@/lib/format';
import { toggleLike } from '@/app/jogo/[slug]/actions';

// Campos que a consulta precisa trazer:
// "profiles!game_entries_user_id_fkey" diz ao banco QUAL ligação usar entre review e perfil
// (sem isso ele se confunde com a tabela de curtidas e não devolve nada).
// "last" são os últimos comentários, para a conversa já aparecer embaixo da review.
export const REVIEW_SELECT = `id, rating, review, has_spoiler, spoiler_scope, status, updated_at, user_id, game_id, profiles!game_entries_user_id_fkey(${PROFILE_FIELDS}), games(slug, name, cover_url, artwork_url), review_likes(user_id), review_comments(count), last:review_comments(id, body, created_at, profiles(${PROFILE_FIELDS}))`;

// Usar junto com REVIEW_SELECT: traz só os 2 comentários mais recentes
export const withLast = (query) => query.order('created_at', { referencedTable: 'last', ascending: false }).limit(2, { referencedTable: 'last' });

export const nameOf = (p) => p?.display_name || p?.username || 'Alguém';
export const commentsOf = (entry) => entry.review_comments?.[0]?.count || 0;

// Os últimos comentários, do mais antigo para o mais novo
export function LastWords({ entry }) {
  const list = [...(entry.last || [])].reverse();
  if (!list.length || entry.has_spoiler) return null;
  return (
    <div className="talk">
      {list.map((c) => (
        <p key={c.id}>
          <Avatar profile={c.profiles} size={28} />
          <span><Link href={`/u/${c.profiles.username}`}><b>{nameOf(c.profiles)}</b></Link> {excerpt(c.body, 140).text}</span>
        </p>
      ))}
    </div>
  );
}

export default function ReviewCard({ entry, userId, showGame = true, path = '/', full = false }) {
  const p = entry.profiles;
  const g = entry.games;
  const likes = entry.review_likes?.length || 0;
  const liked = !!userId && entry.review_likes?.some((l) => l.user_id === userId);
  const comments = commentsOf(entry);
  const url = `/review/${entry.id}`;
  const long = entry.review.length > 260;
  const short = full ? { text: entry.review, cut: false } : entry.review.length > 700 ? excerpt(entry.review, 560) : { text: entry.review, cut: false };
  const body = (
    <p className={`rq ${long ? 'long' : ''}`}>
      {short.text} {short.cut && <Link href={url} className="link">Ler tudo</Link>}
    </p>
  );
  return (
    <article className="rv">
      <div className="rv-head">
        <div className="who">
          <Avatar profile={p} size={40} />
          <p>
            <Link href={`/u/${p.username}`}><b>{nameOf(p)}</b></Link>
            {showGame && g && <> <span className="muted">sobre</span> <Link href={`/jogo/${g.slug}`}><b>{g.name}</b></Link></>}
            <br />
            <Stars rating={entry.rating} /> <Link href={url} className="muted small">{timeAgo(entry.updated_at)}</Link>
          </p>
        </div>
        {showGame && g && <Link href={`/jogo/${g.slug}`} tabIndex={-1} aria-hidden="true"><Cover game={g} width={full ? 84 : 56} alt={false} /></Link>}
      </div>
      {entry.has_spoiler ? (
        <details className="sp">
          <summary>
            <Icon name="lock" size={18} />
            <span>Tem spoiler{entry.spoiler_scope ? <> até: <b>{entry.spoiler_scope}</b></> : ''}</span>
            <u>Ler mesmo assim</u>
          </summary>
          {body}
        </details>
      ) : (
        body
      )}
      {!full && <LastWords entry={entry} />}
      <div className="rv-acts">
        {userId ? (
          <form action={toggleLike}>
            <input type="hidden" name="entry_id" value={entry.id} />
            <input type="hidden" name="liked" value={liked ? '1' : '0'} />
            <input type="hidden" name="path" value={path} />
            <SubmitButton pendingText="…" className={`lk ${liked ? 'on' : ''}`} aria-pressed={liked}>{liked ? 'Curtido' : 'Curtir'}{likes ? ` · ${likes}` : ''}</SubmitButton>
          </form>
        ) : (
          likes > 0 && <span className="lk">{plural(likes, 'curtida', 'curtidas')}</span>
        )}
        {!full && <Link href={url} className="lk"><Icon name="reply" size={17} />{comments ? plural(comments, 'resposta', 'respostas') : 'Responder'}</Link>}
        <ShareButton path={url} image={`/api/cartao/review/${entry.id}`} fileName={`savepoint-${g?.slug || 'review'}.png`}
          text={`${nameOf(p)} sobre ${g?.name}, no Savepoint:`} />
      </div>
    </article>
  );
}
