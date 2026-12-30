import { createAdminClient } from '@/lib/supabase/admin';

const API = 'https://api.steampowered.com';
const steamKey = () => process.env.STEAM_API_KEY;
export const steamReady = () => !!steamKey();

async function getJson(url, options) {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), ...options });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

// Descobre o número do jogo na Steam (appid) pelo link da loja que o IGDB guarda
export async function steamAppIdFor(game, igdbQuery) {
  if (game.steam_appid) return game.steam_appid;
  const data = await igdbQuery('games', `fields websites.url; where id = ${Number(game.id)}; limit 1;`, 86400);
  const urls = (data?.[0]?.websites || []).map((w) => w.url || '');
  for (const u of urls) {
    const m = u.match(/store\.steampowered\.com\/app\/(\d+)/);
    if (m) {
      const appid = Number(m[1]);
      await createAdminClient().from('games').update({ steam_appid: appid }).eq('id', game.id);
      return appid;
    }
  }
  return null;
}

// Platina = todas as conquistas desbloqueadas, em jogo com pelo menos 5
// (senão um jogo de uma conquista só já valeria uma platina)
const MIN_ACHIEVEMENTS = 5;

// Confere as conquistas da pessoa no jogo
export async function steamAchievements(steamId, appid) {
  if (!steamKey()) return { error: 'A ligação com a Steam ainda não foi configurada nesta versão do site.' };
  const url = new URL(`${API}/ISteamUserStats/GetPlayerAchievements/v1/`);
  url.searchParams.set('key', steamKey());
  url.searchParams.set('steamid', steamId);
  url.searchParams.set('appid', String(appid));
  const { status, data } = await getJson(url, { cache: 'no-store' });
  const stats = data?.playerstats;
  if (!stats || stats.success === false) {
    const msg = String(stats?.error || '');
    if (/not public|private/i.test(msg) || status === 403)
      return { error: 'Seu perfil ou os detalhes de jogo na Steam estão privados. Deixe públicos e tente de novo.', private: true };
    if (/no stats/i.test(msg)) return { error: 'Este jogo não tem conquistas na Steam.', none: true };
    return { error: 'Não encontramos esse jogo na sua conta Steam.', none: true };
  }
  const list = stats.achievements || [];
  if (!list.length) return { error: 'Este jogo não tem conquistas na Steam.', none: true };
  const done = list.filter((a) => a.achieved === 1);
  const last = Math.max(0, ...done.map((a) => Number(a.unlocktime) || 0));
  return { total: list.length, done: done.length, platinum: done.length === list.length && list.length >= MIN_ACHIEVEMENTS, lastAt: last ? new Date(last * 1000).toISOString() : null };
}

// Raridade: a % de jogadores que tem a conquista mais difícil do jogo
export async function steamRarity(appid) {
  const { data } = await getJson(`${API}/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/?gameid=${Number(appid)}`, { next: { revalidate: 86400 } });
  const list = (data?.achievementpercentages?.achievements || []).map((a) => Number(a.percent)).filter(Number.isFinite);
  return list.length ? Math.round(Math.min(...list) * 10) / 10 : null;
}

// Jogos da conta com o tempo jogado. appid = só aquele jogo.
export async function steamOwned(steamId, appid) {
  if (!steamKey()) return [];
  const input = { steamid: steamId, include_appinfo: true, include_played_free_games: true };
  if (appid) input.appids_filter = [Number(appid)];
  const url = new URL(`${API}/IPlayerService/GetOwnedGames/v1/`);
  url.searchParams.set('key', steamKey());
  url.searchParams.set('input_json', JSON.stringify(input));
  const { data } = await getJson(url, { cache: 'no-store' });
  return data?.response?.games || [];
}

export async function getPlayerName(steamId) {
  if (!steamKey()) return null;
  try {
    const { data } = await getJson(`${API}/ISteamUser/GetPlayerSummaries/v2/?key=${steamKey()}&steamids=${steamId}`, { cache: 'no-store' });
    return data?.response?.players?.[0]?.personaname || null;
  } catch {
    return null;
  }
}

// Guarda o progresso (e a platina, se tiver) no nosso banco
export async function saveSteamProgress(userId, gameId, { result, minutes, rarity }) {
  const admin = createAdminClient();
  await admin.from('steam_progress').upsert({
    user_id: userId, game_id: gameId, done: result?.done || 0, total: result?.total || 0, minutes: Math.round(minutes || 0),
    ...(rarity != null ? { rarity } : {}), updated_at: new Date().toISOString(),
  });
  if (!result?.platinum) return false;
  const row = { user_id: userId, game_id: gameId, source: 'steam', achievements: result.total };
  if (rarity != null) row.rarity = rarity;
  if (result.lastAt) row.earned_at = result.lastAt;
  // não mexe na data de verificação de quem já tinha a platina registrada
  const { error } = await admin.from('platinums').upsert(row);
  return !error;
}

const FRESH = 20 * 60 * 1000;

// Progresso da pessoa neste jogo. Consulta a Steam no máximo a cada 20 minutos.
export async function syncSteamGame(userId, steamId, gameId, igdbQuery, force = false) {
  const admin = createAdminClient();
  const read = async () => {
    const [{ data: row }, { data: plat }] = await Promise.all([
      admin.from('steam_progress').select('*').eq('user_id', userId).eq('game_id', gameId).maybeSingle(),
      admin.from('platinums').select('rarity, earned_at').eq('user_id', userId).eq('game_id', gameId).maybeSingle(),
    ]);
    return row ? { ...row, platinum: plat || null } : plat ? { done: 0, total: 0, minutes: 0, platinum: plat } : null;
  };
  const saved = await read();
  if (!steamReady()) return saved ? { ...saved } : { off: true };
  if (saved?.updated_at && !force && Date.now() - Date.parse(saved.updated_at) < FRESH) return saved;
  const { data: game } = await admin.from('games').select('id, steam_appid').eq('id', gameId).maybeSingle();
  if (!game) return saved;
  const appid = await steamAppIdFor(game, igdbQuery);
  if (!appid) return saved || { none: true };
  const [result, owned, rarity] = await Promise.all([steamAchievements(steamId, appid), steamOwned(steamId, appid), steamRarity(appid).catch(() => null)]);
  if (result.private) return saved || { private: true };
  const minutes = owned.find((g) => g.appid === appid)?.playtime_forever || 0;
  if (result.error && !minutes) return saved || { none: true };
  await saveSteamProgress(userId, gameId, { result: result.error ? null : result, minutes, rarity });
  return read();
}
