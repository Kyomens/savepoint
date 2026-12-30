import { createClient } from '@/lib/supabase/server';
import { profileCard } from '@/lib/cartao';
import { dayKey, plural } from '@/lib/format';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const supabase = createClient();
  const { data: p } = await supabase.from('profiles').select('id, username, display_name, top_games').eq('username', decodeURIComponent(params.username).toLowerCase()).maybeSingle();
  if (!p) return new Response('Não encontrado', { status: 404 });
  const year = dayKey().slice(0, 4);
  const top = (p.top_games || []).slice(0, 3);
  const [{ data: entries }, { data: games }, { data: plats }] = await Promise.all([
    supabase.from('game_entries').select('status, finished_at, review, games(cover_url), rating').eq('user_id', p.id).order('rating', { ascending: false, nullsFirst: false }).limit(1000),
    top.length ? supabase.from('games').select('id, cover_url').in('id', top) : { data: [] },
    supabase.from('platinums').select('rarity, games(name)').eq('user_id', p.id).order('rarity', { ascending: true, nullsFirst: false }),
  ]);
  const all = entries || [];
  const done = all.filter((e) => e.status === 'zerado' && e.finished_at?.startsWith(year)).length;
  const reviews = all.filter((e) => e.review).length;
  const numbers = [
    plural(all.length, 'jogo anotado', 'jogos anotados'),
    done && `${plural(done, 'zerado', 'zerados')} em ${year}`,
    reviews && plural(reviews, 'review', 'reviews'),
    plats?.length && plural(plats.length, 'platina', 'platinas'),
  ].filter(Boolean);
  // sem favoritos escolhidos, usa os mais bem avaliados
  const favorites = top.length ? top.map((id) => (games || []).find((g) => g.id === id)).filter(Boolean) : all.map((e) => e.games).filter(Boolean).slice(0, 3);
  const link = new URL(request.url).searchParams.get('formato') === 'link';
  return profileCard({ name: p.display_name || p.username, username: p.username, numbers, favorites, rarest: plats?.[0]?.games ? { name: plats[0].games.name, rarity: plats[0].rarity } : null }, link);
}
