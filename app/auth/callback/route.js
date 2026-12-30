import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Para onde o link de confirmação do e-mail leva
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const recovery = searchParams.get('tipo') === 'senha';
  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (recovery && !error) return NextResponse.redirect(`${origin}/nova-senha`);
  }
  if (recovery) {
    const msg = 'Esse link expirou ou foi aberto em outro navegador. Peça um novo.';
    return NextResponse.redirect(`${origin}/esqueci-senha?erro=${encodeURIComponent(msg)}`);
  }
  return NextResponse.redirect(`${origin}/editar-perfil?bemvindo=1`);
}
