import Link from 'next/link';
import { getSession } from '@/lib/supabase/server';
import ReviewCard, { REVIEW_SELECT, withLast } from '@/components/ReviewCard';

export const metadata = { title: 'Reviews' };
const PER_PAGE = 20;

export default async function ReviewsPage({ searchParams }) {
  const { supabase, user } = await getSession();
  const friends = searchParams?.de === 'amigos' && !!user;
  const page = Math.max(1, parseInt(searchParams?.pagina, 10) || 1);
  let q = withLast(supabase.from('game_entries').select(REVIEW_SELECT).not('review', 'is', null))
    .order('updated_at', { ascending: false }).range((page - 1) * PER_PAGE, page * PER_PAGE);
  if (friends) {
    const { data } = await supabase.from('follows').select('following_id').eq('follower_id', user.id);
    q = q.in('user_id', data?.length ? data.map((f) => f.following_id) : ['00000000-0000-0000-0000-000000000000']);
  }
  const { data } = await q;
  const list = (data || []).filter((r) => r.games && r.profiles);
  const base = friends ? '/reviews?de=amigos' : '/reviews';
  const href = (n) => (n > 1 ? `${base}${friends ? '&' : '?'}pagina=${n}` : base);
  return (
    <main className="container page narrow">
      <h1 className="display title">Reviews</h1>
      {user && (
        <nav className="tabs" aria-label="De quem" style={{ margin: '12px 0 20px' }}>
          <Link href="/reviews" className={`tab ${friends ? '' : 'on'}`}>Todas</Link>
          <Link href="/reviews?de=amigos" className={`tab ${friends ? 'on' : ''}`}>Só amigos</Link>
        </nav>
      )}
      {!user && <div style={{ height: 20 }} />}
      {list.slice(0, PER_PAGE).map((r) => <ReviewCard key={r.id} entry={r} userId={user?.id} path={href(page)} />)}
      {!list.length && <p className="empty">{friends ? 'Seus amigos ainda não escreveram nada.' : 'Ninguém escreveu nada ainda.'}</p>}
      {(page > 1 || list.length > PER_PAGE) && (
        <nav className="row ln" aria-label="Páginas" style={{ paddingTop: 24, marginTop: 16 }}>
          {page > 1 && <Link className="btn" href={href(page - 1)}>Mais novas</Link>}
          {list.length > PER_PAGE && <Link className="btn" href={href(page + 1)}>Mais antigas</Link>}
        </nav>
      )}
    </main>
  );
}
