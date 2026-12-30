import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSession } from '@/lib/supabase/server';
import { loadActivity } from '@/lib/feed';
import ActivityItem from '@/components/ActivityItem';

export const metadata = { title: 'Seus amigos' };

export default async function AmigosPage() {
  const { supabase, user } = await getSession();
  if (!user) redirect('/entrar');
  const [{ data: follows }, { data: mine }] = await Promise.all([
    supabase.from('follows').select('follower_id, following_id').or(`follower_id.eq.${user.id},following_id.eq.${user.id}`),
    supabase.from('game_entries').select('game_id').eq('user_id', user.id).eq('status', 'quero'),
  ]);
  const friendIds = (follows || []).filter((f) => f.follower_id === user.id).map((f) => f.following_id);
  const followsMe = new Set((follows || []).filter((f) => f.following_id === user.id).map((f) => f.follower_id));
  const wanted = new Set((mine || []).map((e) => e.game_id));
  const activity = await loadActivity(supabase, friendIds, 60);
  return (
    <main className="container page narrow">
      <h1 className="display title" style={{ marginBottom: 24 }}>Seus amigos</h1>
      {activity.length ? (
        <ul>{activity.map((a) => <ActivityItem key={a.id} item={a} alsoWant={wanted.has(a.game_id)} canChat={followsMe.has(a.user_id)} />)}</ul>
      ) : (
        <p className="empty">{friendIds.length ? 'Eles ainda não anotaram nenhum jogo.' : <>Você ainda não segue ninguém. <Link href="/pessoas" className="link">Ver quem está por aqui</Link></>}</p>
      )}
    </main>
  );
}
