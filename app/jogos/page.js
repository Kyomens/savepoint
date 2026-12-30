import Link from 'next/link';
import Cover from '@/components/Cover';
import { getSession } from '@/lib/supabase/server';
import { searchGames, listGames } from '@/lib/igdb';
import Avatar from '@/components/Avatar';
import { SORTS, GENRES, PLATFORMS, PROFILE_FIELDS, formatDate, num } from '@/lib/format';
import FilterBar from './FilterBar';

export const metadata = { title: 'Jogos' };

const PER_PAGE = 48;

// O que aparece embaixo do nome, conforme a ordem escolhida
function detail(sort, g) {
  if (sort === 'critica' && g.critic_score) return `Crítica ${Math.round(g.critic_score)}`;
  if (sort === 'savepoint' && g.avg_stars) return `${num(g.avg_stars)} aqui`;
  if ((sort === 'lancamentos' || sort === 'em-breve') && g.release_date) return formatDate(g.release_date);
  return g.release_year || '';
}

async function savepointRanking(supabase, { genero, ano, page }) {
  let q = supabase.from('game_stats').select('*').gte('ratings_count', 1)
    .order('avg_stars', { ascending: false }).order('ratings_count', { ascending: false })
    .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  const genre = GENRES.find((g) => String(g.id) === String(genero));
  if (genre) q = q.contains('genres', [genre.en]);
  if (parseInt(ano, 10)) q = q.eq('release_year', parseInt(ano, 10));
  const { data, error } = await q;
  if (error) throw new Error('O ranking não carregou. Tenta de novo daqui a pouco.');
  const list = data || [];
  list.hasMore = list.length === PER_PAGE;
  return list;
}

export default async function JogosPage({ searchParams }) {
  const q = String(searchParams?.q || '').trim();
  const ordem = SORTS.some(([id]) => id === searchParams?.ordem) ? searchParams.ordem : 'populares';
  const genero = searchParams?.genero || '';
  const plataforma = searchParams?.plataforma || '';
  const ano = searchParams?.ano || '';
  const page = Math.max(1, parseInt(searchParams?.pagina, 10) || 1);
  const filters = { genre: genero, platform: plataforma, year: ano, page, limit: PER_PAGE };

  // Na busca do topo dá para achar gente também
  let people = [];
  const who = q.toLowerCase().replace(/^@/, '').replace(/[^\p{L}0-9._ ]/gu, '').trim();
  if (who.length >= 2 && page === 1) {
    const { supabase } = await getSession();
    const { data } = await supabase.from('profiles').select(PROFILE_FIELDS).or(`username.ilike.%${who}%,display_name.ilike.%${who}%`).limit(6);
    people = data || [];
  }

  let games = [];
  let error = null;
  try {
    if (q) games = await searchGames(q, filters);
    else if (ordem === 'savepoint') {
      const { supabase } = await getSession();
      games = await savepointRanking(supabase, { genero, ano, page });
    } else games = await listGames({ sort: ordem, ...filters });
  } catch (e) {
    error = e.message;
  }

  const sortLabel = SORTS.find(([id]) => id === ordem)?.[1];
  const parts = [
    q ? `Resultados para “${q}”` : sortLabel,
    GENRES.find((g) => String(g.id) === genero)?.pt,
    PLATFORMS.find((p) => String(p.id) === plataforma)?.label,
    ano,
  ].filter(Boolean);

  const pageHref = (n) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, ordem: ordem === 'populares' ? '' : ordem, genero, plataforma, ano })) if (v) params.set(k, v);
    if (n > 1) params.set('pagina', n);
    return `/jogos${params.toString() ? `?${params}` : ''}`;
  };

  return (
    <main className="container page">
      <h1 className="display title" style={{ marginBottom: 20 }}>Jogos</h1>
      <FilterBar q={q} ordem={ordem} genero={genero} plataforma={plataforma} ano={ano} />
      {people.length > 0 && (
        <section className="row" style={{ gap: '12px 28px', paddingBottom: 24 }} aria-label="Pessoas encontradas">
          <span className="muted">Pessoas:</span>
          {people.map((p) => (
            <Link key={p.id} href={`/u/${p.username}`} className="who"><Avatar profile={p} size={32} /><b>{p.display_name || p.username}</b></Link>
          ))}
        </section>
      )}
      <h2 className="h2" style={{ paddingBottom: 20 }}>{parts.join(', ')}{page > 1 ? `, página ${page}` : ''}</h2>
      {ordem === 'savepoint' && !q && plataforma && <p className="muted small" style={{ paddingBottom: 16 }}>O filtro de plataforma não vale para as notas daqui.</p>}
      {error && <p className="error">{error}</p>}
      {!error && games.length === 0 && (
        <p className="empty">
          {ordem === 'savepoint' && !q ? 'Ninguém deu nota para um jogo assim ainda.' : 'Não achei nenhum jogo. Tenta o nome em inglês ou tira algum filtro.'}
        </p>
      )}
      <div className="covers">
        {games.map((g) => (
          <Link key={g.id} href={`/jogo/${g.slug}`} className="tile">
            <Cover game={g} alt={false} />
            <span><b className="clamp2">{g.name}</b><span className="muted">{q ? g.release_year || '' : detail(ordem, g)}</span></span>
          </Link>
        ))}
      </div>
      {(page > 1 || games.hasMore) && (
        <nav className="row ln" aria-label="Páginas" style={{ marginTop: 40, paddingTop: 24 }}>
          {page > 1 && <Link className="btn" href={pageHref(page - 1)}>Página {page - 1}</Link>}
          {games.hasMore && <Link className="btn" href={pageHref(page + 1)}>Página {page + 1}</Link>}
        </nav>
      )}
      <p className="foot">Dados dos jogos: IGDB. A nota da crítica é a média de sites especializados reunida por eles.</p>
    </main>
  );
}
