import Link from 'next/link';
import { getSession } from '@/lib/supabase/server';
import Avatar from '@/components/Avatar';
import FollowButton from '@/components/FollowButton';
import CopyButton from '@/components/CopyButton';

export const metadata = { title: 'Pessoas' };

export default async function PessoasPage({ searchParams }) {
  const q = String(searchParams?.q || '').trim().toLowerCase().replace(/[^\p{L}0-9._ ]/gu, '');
  const { supabase, user } = await getSession();
  let query = supabase.from('profiles').select('id, username, display_name, avatar_color, avatar_url, bio').order('created_at', { ascending: false }).limit(40);
  if (q) query = query.or(`username.ilike.%${q}%,display_name.ilike.%${q}%`);
  const { data: people } = await query;
  const { data: follows } = user ? await supabase.from('follows').select('following_id').eq('follower_id', user.id) : { data: [] };
  const followingSet = new Set((follows || []).map((f) => f.following_id));
  const list = (people || []).filter((p) => p.id !== user?.id);
  const path = `/pessoas${q ? `?q=${encodeURIComponent(q)}` : ''}`;

  return (
    <main className="container page narrow">
      <div className="top" style={{ alignItems: 'center', paddingBottom: 20 }}>
        <h1 className="display title">Pessoas</h1>
        <CopyButton>Chamar um amigo</CopyButton>
      </div>
      <form action="/pessoas" className="row" role="search" style={{ flexWrap: 'nowrap', marginBottom: 24 }}>
        <label className="sr-only" htmlFor="busca-pessoas">Buscar pessoas</label>
        <input id="busca-pessoas" className="field" type="search" name="q" defaultValue={q} placeholder="Nome ou @" />
        <button className="btn" type="submit">Buscar</button>
      </form>
      {list.length === 0 && <p className="empty">Não achei ninguém com esse nome.</p>}
      {list.map((p) => (
        <div key={p.id} className="act" style={{ gridTemplateColumns: '44px minmax(0, 1fr) auto' }}>
          <Avatar profile={p} size={44} />
          <p>
            <Link href={`/u/${p.username}`}><b>{p.display_name || p.username}</b></Link>
            <span className="muted small ellipsis" style={{ display: 'block' }}>@{p.username}{p.bio ? `. ${p.bio}` : ''}</span>
          </p>
          {user && <FollowButton targetId={p.id} following={followingSet.has(p.id)} path={path} className="btn btn-small" />}
        </div>
      ))}
    </main>
  );
}
