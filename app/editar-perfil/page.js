import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSession } from '@/lib/supabase/server';
import { earnedBadges, loadStats } from '@/lib/badges';
import ProfileEditor from './ProfileEditor';

export const metadata = { title: 'Editar perfil' };

export default async function EditarPerfilPage({ searchParams }) {
  const { supabase, user, profile } = await getSession();
  if (!user) redirect('/entrar');

  const topIds = (profile?.top_games || []).slice(0, 3);
  const [{ data: topData }, { data: recent }, stats, { data: plats }] = await Promise.all([
    topIds.length ? supabase.from('games').select('*').in('id', topIds) : Promise.resolve({ data: [] }),
    supabase.from('game_entries').select('games(*)').eq('user_id', user.id).order('updated_at', { ascending: false }).limit(12),
    loadStats(supabase, user.id),
    supabase.from('platinums').select('games(id, name)').eq('user_id', user.id),
  ]);
  const topGames = [0, 1, 2].map((i) => {
    const g = (topData || []).find((x) => x.id === topIds[i]);
    return g ? { id: g.id, slug: g.slug, name: g.name, cover_url: g.cover_url } : null;
  });

  const artworks = [];
  const seen = new Set();
  for (const g of [...(topData || []), ...(recent || []).map((r) => r.games).filter(Boolean)]) {
    if (g.artwork_url && !seen.has(g.artwork_url)) {
      seen.add(g.artwork_url);
      artworks.push({ url: g.artwork_url, name: g.name });
    }
  }

  return (
    <main className="container page narrow">
      <div className="stack" style={{ gap: 20 }}>
        <div className="top" style={{ paddingBottom: 0 }}>
          <h1 className="display title">Editar perfil</h1>
          <Link href={`/u/${profile?.username}`} className="link small">Ver meu perfil</Link>
        </div>
        {searchParams?.bemvindo && <p className="success">Conta criada. Deixa o perfil com a sua cara e depois anota o primeiro jogo.</p>}
        {searchParams?.erro && <p className="error" role="alert">{searchParams.erro}</p>}
        <ProfileEditor
          profile={profile}
          topGames={topGames}
          artworks={artworks.slice(0, 8)}
          earned={earnedBadges(stats).map((b) => b.id)}
          platinumGames={(plats || []).map((p) => p.games).filter(Boolean)}
        />
      </div>
    </main>
  );
}
