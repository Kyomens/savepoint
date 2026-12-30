import { dayKey, PROFILE_FIELDS } from '@/lib/format';

// O jogo do mês. Nos últimos 7 dias do mês, se o próximo já foi escolhido, mostra o próximo.
export async function currentMonthly(supabase) {
  const [y, m, d] = dayKey().split('-').map(Number);
  const first = (yy, mm) => new Date(Date.UTC(yy, mm - 1, 1)).toISOString().slice(0, 10);
  const now = first(y, m);
  const next = first(y, m + 1);
  const { data } = await supabase.from('monthly_games')
    .select(`month, games(id, slug, name, cover_url, artwork_url), monthly_joins(user_id, created_at, profiles(${PROFILE_FIELDS}))`)
    .in('month', [now, next]).order('month');
  if (!data?.length) return null;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const nextRow = data.find((r) => r.month === next);
  const row = (d > lastDay - 7 && nextRow) || data.find((r) => r.month === now) || nextRow;
  return row?.games ? row : null;
}

export async function isAdmin(supabase, user) {
  if (!user) return false;
  const { data } = await supabase.from('site_admins').select('user_id').eq('user_id', user.id).maybeSingle();
  return !!data;
}
