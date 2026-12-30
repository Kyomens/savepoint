import { createClient } from '@/lib/supabase/server';
import { reviewCard } from '@/lib/cartao';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const { data: e } = await createClient().from('game_entries')
    .select('review, rating, has_spoiler, spoiler_scope, profiles!game_entries_user_id_fkey(username, display_name), games(name, cover_url, artwork_url)')
    .eq('id', Number(params.id) || 0).not('review', 'is', null).maybeSingle();
  if (!e) return new Response('Não encontrado', { status: 404 });
  const link = new URL(request.url).searchParams.get('formato') === 'link';
  return reviewCard({ review: e.review, spoiler: e.has_spoiler, scope: e.spoiler_scope, rating: e.rating, author: e.profiles.display_name || e.profiles.username, game: e.games }, link);
}
