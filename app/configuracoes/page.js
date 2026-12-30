import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSession } from '@/lib/supabase/server';
import { signOut } from '@/app/auth/actions';
import PasswordInput from '@/components/PasswordInput';
import SubmitButton from '@/components/SubmitButton';
import ThemeSetting from './ThemeSetting';
import SteamImport from '@/components/SteamImport';
import { changePassword, unlinkSteam } from './actions';

export const metadata = { title: 'Configurações' };

const OK = {
  senha: 'Senha alterada.',
  steam: 'Steam conectada. Toca em “Puxar minhas platinas” ali embaixo.',
  'steam-off': 'Steam desconectada.',
};

export default async function ConfigPage({ searchParams }) {
  const { supabase, user, profile } = await getSession();
  if (!user) redirect('/entrar');
  const { data: links } = await supabase.from('linked_accounts').select('provider, external_id, display_name').eq('user_id', user.id);
  const steam = (links || []).find((l) => l.provider === 'steam');

  return (
    <main className="container page narrow">
      <div>
        <h1 className="display title" style={{ marginBottom: 24 }}>Configurações</h1>
        {searchParams?.erro && <p className="error" role="alert">{searchParams.erro}</p>}
        {OK[searchParams?.ok] && <p className="success" role="status">{OK[searchParams.ok]}</p>}

        <section className="fsec">
          <h2 className="h2">Perfil</h2>
          <p className="muted small">Foto, capa, cores do perfil, moldura, favoritos e trilha sonora.</p>
          <div><Link href="/editar-perfil" className="btn">Editar perfil</Link></div>
        </section>

        <section className="fsec">
          <h2 className="h2">Aparência do site</h2>
          <ThemeSetting />
          <p className="muted small">As cores do <em>seu perfil</em> (que os outros veem) ficam em Editar perfil.</p>
        </section>

        <section className="fsec">
          <h2 className="h2">Contas de jogos</h2>
          <p className="muted small">As conquistas, as horas e as platinas aparecem sozinhas no seu perfil e na página de cada jogo.</p>
          <div className="row" style={{ justifyContent: 'space-between', borderTop: '1px solid var(--line)', paddingTop: 14 }}>
            <span className="stack" style={{ gap: 2 }}>
              <strong>Steam</strong>
              <span className="muted small">{steam ? `Conectada${steam.display_name ? ` como ${steam.display_name}` : ''}` : 'Não conectada'}</span>
            </span>
            {steam ? (
              <form action={unlinkSteam}><button type="submit" className="btn">Desconectar</button></form>
            ) : (
              <a href="/api/steam/conectar" className="btn btn-solid">Conectar Steam</a>
            )}
          </div>
          {steam && (
            <>
              <SteamImport linked empty />
              <p className="muted small">Se não achar nada, confere na Steam se o perfil e os “Detalhes de jogo” estão públicos.</p>
            </>
          )}
          <div className="row" style={{ justifyContent: 'space-between', borderTop: '1px solid var(--line)', paddingTop: 14 }}>
            <span className="stack" style={{ gap: 2 }}>
              <strong>Xbox</strong>
              <span className="muted small">Em breve</span>
            </span>
            <button type="button" className="btn" disabled>Conectar</button>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', borderTop: '1px solid var(--line)', paddingTop: 14 }}>
            <span className="stack" style={{ gap: 2 }}>
              <strong>PlayStation</strong>
              <span className="muted small">A Sony não deixa outros sites verem os troféus</span>
            </span>
            <button type="button" className="btn" disabled>Indisponível</button>
          </div>
        </section>

        <section className="fsec">
          <h2 className="h2">Conta</h2>
          <p className="small"><span className="muted">Usuário:</span> @{profile?.username} <span className="muted">· E-mail:</span> {user.email}</p>
          <form action={changePassword} className="stack" style={{ gap: 10, maxWidth: 380 }}>
            <label className="form-label">Nova senha<PasswordInput name="password" autoComplete="new-password" minLength={8} /></label>
            <label className="form-label">Repita a nova senha<PasswordInput name="confirm" autoComplete="new-password" minLength={8} /></label>
            <div><SubmitButton pendingText="Trocando…">Trocar senha</SubmitButton></div>
          </form>
          <form action={signOut} style={{ borderTop: '1px solid var(--line)', paddingTop: 14 }}>
            <button type="submit" className="btn">Sair da conta</button>
          </form>
        </section>
      </div>
    </main>
  );
}
