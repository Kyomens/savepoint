import Link from 'next/link';
import { requestPasswordReset } from '@/app/auth/actions';
import SubmitButton from '@/components/SubmitButton';

export const metadata = { title: 'Esqueci minha senha' };

export default function EsqueciSenhaPage({ searchParams }) {
  return (
    <main className="container page" style={{ maxWidth: 440 }}>
      <div className="card stack" style={{ gap: 18, padding: 28 }}>
        <h1 className="display" style={{ fontSize: 28 }}>Esqueci minha senha</h1>
        {searchParams?.erro && <p className="error" role="alert">{searchParams.erro}</p>}
        {searchParams?.enviado ? (
          <p>Se essa conta existir, o link chega no e-mail do cadastro em alguns minutos. Olhe também o spam e abra o link neste mesmo navegador.</p>
        ) : (
          <form action={requestPasswordReset} className="stack" style={{ gap: 14 }}>
            <label className="form-label">
              Usuário ou e-mail
              <input className="field" name="login" required autoComplete="username" autoCapitalize="none" />
            </label>
            <SubmitButton pendingText="Enviando…">Enviar link</SubmitButton>
          </form>
        )}
        <Link href="/entrar" className="muted small">Voltar para o login</Link>
      </div>
    </main>
  );
}
