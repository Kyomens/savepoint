import { PROFILE_FIELDS } from '@/lib/format';

const G = 'games(slug, name, cover_url)';

// O que os amigos fizeram: status, notas, reviews e platinas, do mais novo para o mais antigo
export async function loadActivity(supabase, friendIds, limit = 6) {
  if (!friendIds.length) return [];
  const [e, p] = await Promise.all([
    supabase.from('game_entries')
      .select(`id, game_id, user_id, status, rating, review, has_spoiler, updated_at, profiles!game_entries_user_id_fkey(${PROFILE_FIELDS}), ${G}`)
      .in('user_id', friendIds).order('updated_at', { ascending: false }).limit(limit),
    supabase.from('platinums').select(`game_id, user_id, rarity, earned_at, verified_at, profiles(${PROFILE_FIELDS}), ${G}`)
      .in('user_id', friendIds).order('verified_at', { ascending: false }).limit(limit),
  ]);
  const plats = (p.data || []).map((x) => ({ ...x, id: `p${x.user_id}${x.game_id}`, kind: 'platina', at: x.earned_at || x.verified_at }));
  const entries = (e.data || []).map((x) => ({ ...x, kind: 'registro', at: x.updated_at }));
  return [...plats, ...entries].filter((x) => x.games && x.profiles).sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}

// Escolhe a review que abre a tela de início:
// precisa ter arte e não ter spoiler; amigos, conversa e novidade contam pontos
export function pickFeatured(reviews, friendIds = []) {
  const friends = new Set(friendIds);
  const score = (r) => {
    const days = (Date.now() - new Date(r.updated_at).getTime()) / 86400000;
    const talk = r.review_comments?.[0]?.count || 0;
    const likes = r.review_likes?.length || 0;
    return (friends.has(r.user_id) ? 3 : 0) + talk * 2 + likes * 1.5 + Math.min(r.review.length, 160) / 40 - days / 6;
  };
  const ok = reviews.filter((r) => !r.has_spoiler && r.games?.artwork_url && r.review.trim().length >= 12);
  return ok.sort((a, b) => score(b) - score(a))[0] || null;
}
