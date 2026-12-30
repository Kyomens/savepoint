import { redirect } from 'next/navigation';
import { getSession } from '@/lib/supabase/server';
import { setNewPassword } from '@/app/auth/actions';
import SubmitButton from '@/components/SubmitButton';
import PasswordInput from '@/components/PasswordInput';

export const metadata = { title: 'Nova senha' };

export default async function NovaSenhaPage({ searchParams }) {
  const { user } = await getSession();
  if (!user) redirect('/esqueci-senha');
  return (
    <main className="container page" style={{ maxWidth: 440 }}>
      <div className="card stack" style={{ gap: 18, padding: 28 }}>
        <h1 className="display" style={{ fontSize: 28 }}>Nova senha</h1>
        {searchParams?.erro && <p className="error" role="alert">{searchParams.erro}</p>}
        <form action={setNewPassword} className="stack" style={{ gap: 14 }}>
          <label className="form-label">Nova senha<PasswordInput autoComplete="new-password" minLength={8} /></label>
          <label className="form-label">Repita a senha<PasswordInput name="confirm" autoComplete="new-password" minLength={8} /></label>
          <SubmitButton pendingText="Salvando…">Salvar senha</SubmitButton>
        </form>
      </div>
    </main>
  );
}
