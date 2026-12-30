import Link from 'next/link';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { getSession } from '@/lib/supabase/server';
import ReviewCard, { REVIEW_SELECT, withLast, nameOf } from '@/components/ReviewCard';
import Avatar from '@/components/Avatar';
import SubmitButton from '@/components/SubmitButton';
import { timeAgo, plural, excerpt, PROFILE_FIELDS } from '@/lib/format';
import { addComment, deleteComment } from '@/app/jogo/[slug]/actions';

const load = cache(async (id) => {
  const session = await getSession();
  const { data } = await withLast(session.supabase.from('game_entries').select(REVIEW_SELECT).eq('id', id)).maybeSingle();
  return { ...session, entry: data };
});

export async function generateMetadata({ params }) {
  const { entry } = await load(Number(params.id));
  if (!entry?.review) return { title: 'Review' };
  const title = `${nameOf(entry.profiles)} sobre ${entry.games.name}`;
  const description = entry.has_spoiler ? 'Essa review tem spoiler.' : excerpt(entry.review, 160).text;
  const images = [{ url: `/api/cartao/review/${entry.id}?formato=link`, width: 1200, height: 630 }];
  return { title, description, openGraph: { title, description, images }, twitter: { card: 'summary_large_image', images: images.map((i) => i.url) } };
}

export default async function ReviewPage({ params }) {
  const id = Number(params.id);
  const { supabase, user, entry } = await load(id);
  if (!entry || !entry.review) notFound();
  const { data: comments } = await supabase.from('review_comments')
    .select(`id, body, created_at, user_id, profiles(${PROFILE_FIELDS})`).eq('entry_id', id).order('created_at');
  const list = comments || [];

  return (
    <main className="container page narrow">
      <div style={{ marginTop: -20 }}><ReviewCard entry={entry} userId={user?.id} path={`/review/${id}`} full /></div>
      <section style={{ paddingTop: 32 }}>
        <h1 className="h2" style={{ paddingBottom: 16 }}>{list.length ? plural(list.length, 'resposta', 'respostas') : 'Ninguém respondeu ainda'}</h1>
        {list.map((c) => (
          <div key={c.id} className="ln" style={{ padding: '18px 0' }}>
            <div className="who" style={{ alignItems: 'flex-start' }}>
              <Avatar profile={c.profiles} size={36} />
              <div>
                <p><Link href={`/u/${c.profiles.username}`}><b>{nameOf(c.profiles)}</b></Link> <span className="muted small">{timeAgo(c.created_at)}</span></p>
                <p className="prose">{c.body}</p>
                {user?.id === c.user_id && (
                  <form action={deleteComment}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="entry_id" value={id} />
                    <SubmitButton className="lk" pendingText="Apagando…">Apagar</SubmitButton>
                  </form>
                )}
              </div>
            </div>
          </div>
        ))}
        {user ? (
          <form action={addComment} className="stack ln" style={{ paddingTop: 24 }}>
            <input type="hidden" name="entry_id" value={id} />
            <label className="sr-only" htmlFor="responder">Sua resposta</label>
            <textarea key={list.length} id="responder" className="field" name="body" rows={3} maxLength={2000} required placeholder={user.id === entry.user_id ? 'Continua a conversa' : `Responde ${nameOf(entry.profiles)}`} />
            <div><SubmitButton pendingText="Enviando…">Responder</SubmitButton></div>
          </form>
        ) : (
          <p className="empty"><Link href="/entrar" className="link">Entra</Link> pra responder.</p>
        )}
      </section>
    </main>
  );
}
