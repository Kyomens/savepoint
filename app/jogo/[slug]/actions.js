'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { igdb, getGameBySlug, slugsForSteam } from '@/lib/igdb';
import { syncSteamGame, steamAchievements, steamOwned, steamRarity, saveSteamProgress, steamReady } from '@/lib/steam';

async function requireUser() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/entrar');
  return { supabase, user };
}

export async function saveEntry(formData) {
  const { supabase, user } = await requireUser();
  const gameId = Number(formData.get('game_id'));
  const slug = String(formData.get('slug'));
  const status = String(formData.get('status') || '') || null;
  const ratingRaw = Number(formData.get('rating') || 0);
  const rating = ratingRaw >= 1 && ratingRaw <= 10 ? Math.round(ratingRaw) : null;
  const finishedRaw = String(formData.get('finished_at') || '');
  const finishedAt = status === 'zerado' && /^\d{4}-\d{2}-\d{2}$/.test(finishedRaw) ? finishedRaw : null;

  // Mudar nota ou status não mexe no texto: ele só muda ao clicar em "Publicar review"
  const publish = formData.get('publish') === '1';
  let review = String(formData.get('review') || '').trim().slice(0, 5000) || null;
  let hasSpoiler = formData.get('has_spoiler') === 'on';
  let spoilerScope = hasSpoiler ? String(formData.get('spoiler_scope') || '').trim().slice(0, 80) || null : null;

  const { data: current, error: readError } = await supabase.from('game_entries').select('status, review, has_spoiler, spoiler_scope')
    .eq('user_id', user.id).eq('game_id', gameId).maybeSingle();
  if (readError) return { error: 'Não deu pra salvar. Tenta de novo.' };
  if (!publish) {
    review = current?.review ?? null;
    hasSpoiler = current?.has_spoiler ?? false;
    spoilerScope = current?.spoiler_scope ?? null;
  }

  const statusChanged = (current?.status ?? null) !== status;
  if (!status && !rating && !review) {
    await supabase.from('game_entries').delete().eq('user_id', user.id).eq('game_id', gameId);
  } else {
    const { error } = await supabase.from('game_entries').upsert(
      {
        user_id: user.id,
        game_id: gameId,
        status: status && ['jogando', 'zerado', 'abandonado', 'quero'].includes(status) ? status : null,
        rating,
        finished_at: finishedAt,
        review,
        has_spoiler: hasSpoiler,
        spoiler_scope: spoilerScope,
        updated_at: new Date().toISOString(),
        // quando o status mudou de verdade: é o que avisa os amigos
        ...(statusChanged ? { status_at: status ? new Date().toISOString() : null } : {}),
      },
      { onConflict: 'user_id,game_id' }
    );
    if (error) return { error: 'Não deu pra salvar. Tenta de novo.' };
  }
  revalidatePath(`/jogo/${slug}`);
  revalidatePath('/');
  return { ok: true };
}

export async function toggleLike(formData) {
  const { supabase, user } = await requireUser();
  const entryId = Number(formData.get('entry_id'));
  const liked = formData.get('liked') === '1';
  if (liked) await supabase.from('review_likes').delete().eq('entry_id', entryId).eq('user_id', user.id);
  else await supabase.from('review_likes').insert({ entry_id: entryId, user_id: user.id });
  revalidatePath(String(formData.get('path') || '/'));
}

export async function addComment(formData) {
  const { supabase, user } = await requireUser();
  const entryId = Number(formData.get('entry_id'));
  const body = String(formData.get('body') || '').trim().slice(0, 2000);
  if (body) await supabase.from('review_comments').insert({ entry_id: entryId, user_id: user.id, body });
  revalidatePath(`/review/${entryId}`);
}

export async function deleteComment(formData) {
  const { supabase, user } = await requireUser();
  const id = Number(formData.get('id'));
  await supabase.from('review_comments').delete().eq('id', id).eq('user_id', user.id);
  revalidatePath(`/review/${formData.get('entry_id')}`);
}

export async function report(formData) {
  const { supabase, user } = await requireUser();
  await supabase.from('reports').insert({
    reporter_id: user.id,
    kind: String(formData.get('kind')),
    target_id: String(formData.get('target_id')),
    reason: String(formData.get('reason') || '').slice(0, 500) || null,
  });
  revalidatePath(String(formData.get('path') || '/'));
}

// Busca de novo na Steam as conquistas deste jogo (botão "Atualizar")
export async function refreshSteam(formData) {
  const { supabase, user } = await requireUser();
  const { data: link } = await supabase.from('linked_accounts').select('external_id').eq('user_id', user.id).eq('provider', 'steam').maybeSingle();
  if (link) await syncSteamGame(user.id, link.external_id, Number(formData.get('game_id')), igdb, true).catch((e) => console.error('steam:', e.message));
  revalidatePath(`/jogo/${formData.get('slug')}`);
}

// Procura platinas na conta inteira da Steam, um pedaço por vez (o navegador chama até acabar)
const BATCH = 12;
export async function importPlatinums(offset = 0) {
  const { supabase, user } = await requireUser();
  const { data: link } = await supabase.from('linked_accounts').select('external_id').eq('user_id', user.id).eq('provider', 'steam').maybeSingle();
  if (!link) return { error: 'Liga sua Steam em Configurações primeiro.' };
  if (!steamReady()) return { error: 'A ligação com a Steam ainda não foi configurada nesta versão do site.' };
  try {
    const owned = (await steamOwned(link.external_id)).filter((g) => g.playtime_forever >= 30 && g.has_community_visible_stats)
      .sort((a, b) => b.playtime_forever - a.playtime_forever);
    if (!owned.length) return { error: 'A Steam não mostrou nenhum jogo. Confere se os “Detalhes de jogo” estão públicos nas configurações de privacidade de lá.' };
    const start = Math.max(0, Number(offset) || 0);
    const slice = owned.slice(start, start + BATCH);
    const results = await Promise.all(slice.map((g) => steamAchievements(link.external_id, g.appid).catch(() => ({ error: 'falhou' }))));
    if (results.length && results.every((r) => r.private)) return { error: results[0].error };
    // guarda as platinas e também o que já passou da metade (vira "quase platina" no perfil)
    const keep = slice.map((g, i) => ({ g, result: results[i] }))
      .filter(({ result: r }) => r.platinum || (r.total >= 5 && r.done < r.total && r.done / r.total >= 0.5));
    const slugs = await slugsForSteam(keep.map((k) => k.g.appid));
    const found = [];
    for (const { g, result } of keep) {
      const slug = slugs[g.appid];
      const game = slug ? await getGameBySlug(slug).catch(() => null) : null;
      if (!game) continue;
      const rarity = await steamRarity(g.appid).catch(() => null);
      if (await saveSteamProgress(user.id, game.id, { result, minutes: g.playtime_forever, rarity })) found.push(game.name);
    }
    const next = start + BATCH;
    return { total: owned.length, seen: Math.min(next, owned.length), next: next < owned.length ? next : null, found };
  } catch (e) {
    console.error('importPlatinums:', e.message);
    return { error: 'A Steam não respondeu. Tenta de novo daqui a pouco.' };
  }
}
