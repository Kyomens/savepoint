'use server';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const back = (path, msg) => redirect(`${path}?erro=${encodeURIComponent(msg)}`);

export async function signIn(formData) {
  const login = String(formData.get('login') || '').trim();
  const password = String(formData.get('password') || '');
  if (!login || !password) back('/entrar', 'Preencha o usuário e a senha.');

  // Entra com o nome de usuário: buscamos o e-mail da conta por trás dos panos
  let email = login;
  if (!login.includes('@')) {
    const admin = createAdminClient();
    const { data: profile } = await admin.from('profiles').select('id').eq('username', login.toLowerCase()).maybeSingle();
    if (!profile) back('/entrar', 'Usuário ou senha incorretos.');
    const { data } = await admin.auth.admin.getUserById(profile.id);
    email = data?.user?.email;
    if (!email) back('/entrar', 'Usuário ou senha incorretos.');
  }

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) back('/entrar', 'Usuário ou senha incorretos.');
  redirect('/');
}

export async function signUp(formData) {
  const username = String(formData.get('username') || '').trim().toLowerCase();
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '');

  if (!/^[a-z0-9._]{3,20}$/.test(username)) back('/cadastro', 'O nome de usuário precisa ter de 3 a 20 caracteres: letras minúsculas, números, ponto ou _.');
  if (password.length < 8) back('/cadastro', 'A senha precisa ter pelo menos 8 caracteres.');

  const admin = createAdminClient();
  const { data: taken } = await admin.from('profiles').select('id').eq('username', username).maybeSingle();
  if (taken) back('/cadastro', 'Esse nome de usuário já está em uso.');

  const origin = process.env.NEXT_PUBLIC_SITE_URL || `https://${headers().get('host')}`;
  const supabase = createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username, display_name: username }, emailRedirectTo: `${origin}/auth/callback` },
  });
  if (error) back('/cadastro', error.message.includes('registered') ? 'Esse e-mail já tem conta. Tente entrar.' : 'Não foi possível criar a conta. Tente de novo.');
  if (!data.session) redirect('/entrar?aviso=confirme');
  redirect('/editar-perfil?bemvindo=1');
}

// Manda o link de nova senha. A resposta é sempre igual, para não revelar quem tem conta.
export async function requestPasswordReset(formData) {
  const login = String(formData.get('login') || '').trim();
  if (!login) back('/esqueci-senha', 'Digite seu usuário ou e-mail.');
  let email = login;
  if (!login.includes('@')) {
    const admin = createAdminClient();
    const { data: profile } = await admin.from('profiles').select('id').eq('username', login.toLowerCase()).maybeSingle();
    email = null;
    if (profile) email = (await admin.auth.admin.getUserById(profile.id)).data?.user?.email;
  }
  if (email) {
    const origin = process.env.NEXT_PUBLIC_SITE_URL || `https://${headers().get('host')}`;
    const { error } = await createClient().auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback?tipo=senha` });
    if (error) console.error('recuperar senha:', error.message);
  }
  redirect('/esqueci-senha?enviado=1');
}

export async function setNewPassword(formData) {
  const password = String(formData.get('password') || '');
  if (password.length < 8) back('/nova-senha', 'A senha precisa ter pelo menos 8 caracteres.');
  if (password !== String(formData.get('confirm') || '')) back('/nova-senha', 'As duas senhas não são iguais.');
  const { error } = await createClient().auth.updateUser({ password });
  if (error) back('/nova-senha', 'Não foi possível trocar a senha. Use uma diferente da atual ou peça um novo link.');
  redirect('/');
}

export async function signOut() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect('/');
}
