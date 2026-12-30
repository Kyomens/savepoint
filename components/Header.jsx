import Link from 'next/link';
import { getSession } from '@/lib/supabase/server';
import ThemeToggle from './ThemeToggle';
import UserMenu from './UserMenu';
import ChatDock from './ChatDock';
import NoticeBell from './NoticeBell';
import NavLinks from './NavLinks';
import QuickLog from './QuickLog';
import Icon from './Icons';

export default async function Header() {
  const { profile } = await getSession();
  return (
    <>
      <header className="header">
        <div className="container head">
          <span className="logo">savepoint</span>
          <NavLinks />
          <div className="head-right">
            <form action="/jogos" className="find" role="search">
              <Icon name="search" size={18} />
              <input type="search" name="q" placeholder="Buscar jogo ou pessoa" aria-label="Buscar jogo ou pessoa" />
            </form>
            <ThemeToggle />
            {profile ? (
              <>
                <NoticeBell />
                <UserMenu profile={profile} />
                <QuickLog />
              </>
            ) : (
              <>
                <Link href="/entrar" className="btn btn-small">Entrar</Link>
                <Link href="/cadastro" className="btn btn-accent main-btn">Criar conta</Link>
              </>
            )}
          </div>
        </div>
      </header>
      {profile && <ChatDock me={{ id: profile.id, username: profile.username }} />}
    </>
  );
}
