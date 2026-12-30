import Link from 'next/link';
import { signUp } from '@/app/auth/actions';
import SubmitButton from '@/components/SubmitButton';
import PasswordInput from '@/components/PasswordInput';

export const metadata = { title: 'Criar conta' };

export default function CadastroPage({ searchParams }) {
  return (
    <main className="container page form-page">
      <div className="stack" style={{ gap: 20 }}>
        <h1 className="display title">Criar conta</h1>
        <p className="muted">É de graça. Você escolhe um nome, um e-mail e pronto.</p>
        {searchParams?.erro && <p className="error" role="alert">{searchParams.erro}</p>}
        <form action={signUp} className="stack" style={{ gap: 14 }}>
          <label className="form-label">
            Nome de usuário
            <input className="field" name="username" required minLength={3} maxLength={20} pattern="[a-zA-Z0-9._]+" autoComplete="username" placeholder="ex: bia.games" />
            <span className="hint">Letras, números, ponto ou _. Vai aparecer no endereço do seu perfil.</span>
          </label>
          <label className="form-label">
            E-mail
            <input className="field" type="email" name="email" required autoComplete="email" />
          </label>
          <label className="form-label">
            Senha
            <PasswordInput autoComplete="new-password" minLength={8} />
            <span className="hint">Pelo menos 8 caracteres.</span>
          </label>
          <SubmitButton pendingText="Criando…">Criar conta</SubmitButton>
        </form>
        <p className="muted small">
          Já tem conta? <Link href="/entrar" className="link">Entrar</Link>
        </p>
      </div>
    </main>
  );
}
