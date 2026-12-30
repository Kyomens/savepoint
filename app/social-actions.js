'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isAdmin } from '@/lib/monthly';

async function requireUser() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/entrar');
  return { supabase, user };
}

export async function toggleFollow(formData) {
  const { supabase, user } = await requireUser();
  const target = String(formData.get('target_id'));
  const following = formData.get('following') === '1';
  if (target === user.id) return;
  if (following) await supabase.from('follows').delete().eq('follower_id', user.id).eq('following_id', target);
  else await supabase.from('follows').insert({ follower_id: user.id, following_id: target });
  revalidatePath(String(formData.get('path') || '/'));
  revalidatePath('/');
}

// ---------- Avisos ----------
export async function markNoticesSeen() {
  const { supabase, user } = await requireUser();
  await supabase.from('notice_state').upsert({ user_id: user.id, seen_at: new Date().toISOString() });
}

// ---------- Jogo do mês ----------
export async function toggleMonthly(formData) {
  const { supabase, user } = await requireUser();
  const month = String(formData.get('month'));
  if (formData.get('joined') === '1') await supabase.from('monthly_joins').delete().eq('month', month).eq('user_id', user.id);
  else await supabase.from('monthly_joins').insert({ month, user_id: user.id });
  revalidatePath(String(formData.get('path') || '/'));
  revalidatePath('/');
}

// Só quem cuida do site escolhe (tabela site_admins)
export async function setMonthlyGame(formData) {
  const { supabase, user } = await requireUser();
  if (!(await isAdmin(supabase, user))) return;
  const month = String(formData.get('month'));
  const gameId = Number(formData.get('game_id'));
  if (!/^\d{4}-\d{2}-01$/.test(month) || !gameId) return;
  const admin = createAdminClient();
  // trocar o jogo zera a lista de quem ia jogar o anterior
  await admin.from('monthly_games').delete().eq('month', month);
  if (formData.get('remove') !== '1') await admin.from('monthly_games').insert({ month, game_id: gameId });
  revalidatePath(String(formData.get('path') || '/'));
  revalidatePath('/');
}
