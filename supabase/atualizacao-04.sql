-- =====================================================================
-- SAVEPOINT — ATUALIZAÇÃO 04
-- Avisos, jogo do mês, estante de platinas e feitos.
-- Só CRIA colunas, tabelas e funções novas: não apaga nem altera nenhum dado.
-- Rode depois da 03. Pode rodar mais de uma vez.
-- =====================================================================

-- ---------- Datas que faltavam ----------
-- (as curtidas e votos antigos ficam sem data; os novos passam a ter)
alter table public.review_likes add column if not exists created_at timestamptz;
alter table public.review_likes alter column created_at set default now();
alter table public.post_votes add column if not exists created_at timestamptz;
alter table public.post_votes alter column created_at set default now();
-- quando a pessoa mudou o status do jogo (editar a review não conta)
alter table public.game_entries add column if not exists status_at timestamptz;
-- dia do lançamento do jogo
alter table public.games add column if not exists released_at date;

-- ---------- Platinas: raridade e data ----------
alter table public.platinums add column if not exists rarity numeric;       -- % de quem tem a conquista mais difícil do jogo
alter table public.platinums add column if not exists achievements int;     -- total de conquistas
alter table public.platinums add column if not exists earned_at timestamptz; -- dia da última conquista

-- Conquistas e horas na Steam (só o servidor grava)
create table if not exists public.steam_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id bigint not null references public.games(id) on delete cascade,
  done int not null default 0,
  total int not null default 0,
  minutes int not null default 0,
  rarity numeric,
  updated_at timestamptz not null default now(),
  primary key (user_id, game_id)
);
alter table public.steam_progress enable row level security;
drop policy if exists "leitura publica" on public.steam_progress;
create policy "leitura publica" on public.steam_progress for select using (true);

-- ---------- Quem cuida do site ----------
create table if not exists public.site_admins (
  user_id uuid primary key references public.profiles(id) on delete cascade
);
alter table public.site_admins enable row level security;
drop policy if exists "ver se sou eu" on public.site_admins;
create policy "ver se sou eu" on public.site_admins for select using (auth.uid() = user_id);

-- ---------- Jogo do mês ----------
create table if not exists public.monthly_games (
  month date primary key check (extract(day from month) = 1),
  game_id bigint not null references public.games(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.monthly_games enable row level security;
drop policy if exists "leitura publica" on public.monthly_games;
create policy "leitura publica" on public.monthly_games for select using (true);

create table if not exists public.monthly_joins (
  month date not null references public.monthly_games(month) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (month, user_id)
);
alter table public.monthly_joins enable row level security;
drop policy if exists "leitura publica" on public.monthly_joins;
create policy "leitura publica" on public.monthly_joins for select using (true);
-- só dá para entrar no mês atual ou no próximo (assim ninguém ganha a insígnia de um mês que já passou)
drop policy if exists "entrar no mes" on public.monthly_joins;
create policy "entrar no mes" on public.monthly_joins for insert to authenticated with check (
  auth.uid() = user_id
  and month >= date_trunc('month', now() at time zone 'America/Sao_Paulo')::date
  and month <= (date_trunc('month', now() at time zone 'America/Sao_Paulo') + interval '1 month')::date
);
drop policy if exists "sair do mes" on public.monthly_joins;
create policy "sair do mes" on public.monthly_joins for delete to authenticated using (
  auth.uid() = user_id
  and month >= date_trunc('month', now() at time zone 'America/Sao_Paulo')::date
);

-- ---------- Avisos ----------
-- Até quando cada pessoa já viu os avisos (só ela enxerga)
create table if not exists public.notice_state (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  seen_at timestamptz not null default now()
);
alter table public.notice_state enable row level security;
drop policy if exists "meus avisos: ver" on public.notice_state;
create policy "meus avisos: ver" on public.notice_state for select using (auth.uid() = user_id);
drop policy if exists "meus avisos: criar" on public.notice_state;
create policy "meus avisos: criar" on public.notice_state for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "meus avisos: marcar" on public.notice_state;
create policy "meus avisos: marcar" on public.notice_state for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Os avisos não ficam guardados: são montados na hora a partir do que já existe
-- (respostas, curtidas, seguidores, amigos zerando jogos). Apagou o comentário, o aviso some junto.
create or replace function public.my_notices(lim int default 60)
returns table (kind text, at timestamptz, actor_id uuid, others int, entry_id bigint, post_id bigint, game_id bigint, body text)
language sql stable security invoker set search_path = public as $$
  with me as (select auth.uid() as id),
  since as (select now() - interval '60 days' as t),
  friends as (select f.following_id as id from follows f, me where f.follower_id = me.id),
  ev as (
    -- responderam a minha review
    select 'comment'::text as kind, c.created_at as at, c.user_id as actor_id, 0 as others, e.id as entry_id, null::bigint as post_id, e.game_id, left(c.body, 160) as body
    from review_comments c join game_entries e on e.id = c.entry_id, me, since
    where e.user_id = me.id and c.user_id <> me.id and c.created_at > since.t
    union all
    -- continuaram uma conversa em que eu comentei
    select 'thread', c.created_at, c.user_id, 0, e.id, null, e.game_id, left(c.body, 160)
    from review_comments c join game_entries e on e.id = c.entry_id, me, since
    where e.user_id <> me.id and c.user_id <> me.id and c.created_at > since.t
      and exists (select 1 from review_comments m where m.entry_id = e.id and m.user_id = me.id and m.created_at < c.created_at)
    union all
    -- curtiram a minha review (juntas em um aviso só)
    select 'like', max(l.created_at), (array_agg(l.user_id order by l.created_at desc))[1], count(*)::int - 1, e.id, null, e.game_id, null
    from review_likes l join game_entries e on e.id = l.entry_id, me, since
    where e.user_id = me.id and l.user_id <> me.id and l.created_at > since.t
    group by e.id, e.game_id
    union all
    -- começaram a me seguir
    select 'follow', f.created_at, f.follower_id, 0, null, null, null, null
    from follows f, me, since where f.following_id = me.id and f.created_at > since.t
    union all
    -- responderam o meu post
    select 'reply', r.created_at, r.user_id, 0, null, p.id, p.game_id, left(r.body, 160)
    from post_replies r join posts p on p.id = r.post_id, me, since
    where p.user_id = me.id and r.user_id <> me.id and r.created_at > since.t
    union all
    -- amigo zerou um jogo que também está na minha lista
    select 'finished', coalesce(e.status_at, e.updated_at), e.user_id, 0, e.id, null, e.game_id, m.status
    from game_entries e join friends fr on fr.id = e.user_id join game_entries m on m.game_id = e.game_id, me, since
    where m.user_id = me.id and e.status = 'zerado' and coalesce(e.status_at, e.updated_at) > since.t
    union all
    -- amigo quer jogar o mesmo que eu
    select 'same', coalesce(e.status_at, e.updated_at), e.user_id, 0, e.id, null, e.game_id, m.status
    from game_entries e join friends fr on fr.id = e.user_id join game_entries m on m.game_id = e.game_id, me, since
    where m.user_id = me.id and e.status = 'quero' and m.status in ('quero', 'jogando') and coalesce(e.status_at, e.updated_at) > since.t
    union all
    -- amigo platinou
    select 'platinum', coalesce(p.earned_at, p.verified_at), p.user_id, 0, null, null, p.game_id, p.rarity::text
    from platinums p join friends fr on fr.id = p.user_id, since where coalesce(p.earned_at, p.verified_at) > since.t
    union all
    -- saiu o jogo do mês
    select 'month', g.created_at, null, 0, null, null, g.game_id, g.month::text
    from monthly_games g, me, since
    where me.id is not null and g.created_at > since.t and g.month >= date_trunc('month', now() at time zone 'America/Sao_Paulo')::date
  )
  select * from ev where at is not null order by at desc limit least(greatest(lim, 1), 200);
$$;

create or replace function public.my_notice_count()
returns int language sql stable security invoker set search_path = public as $$
  select count(*)::int from my_notices(200) n
  where n.at > coalesce((select seen_at from notice_state where user_id = auth.uid()), now() - interval '30 days');
$$;

-- ---------- Feitos: insígnias que contam uma história ----------
create or replace function public.user_feats(uid uuid)
returns jsonb language sql stable security invoker set search_path = public as $$
  with mine as (select * from game_entries where user_id = uid),
  first_rated as (
    select g.slug, g.name, (select count(*) from game_entries o where o.game_id = m.game_id and o.user_id <> uid and (o.rating is not null or o.review is not null)) as n
    from mine m join games g on g.id = m.game_id
    where (m.rating is not null or m.review is not null)
      and not exists (select 1 from game_entries o where o.game_id = m.game_id and o.user_id <> uid and (o.rating is not null or o.review is not null) and o.created_at < m.created_at)
  ),
  pulled as (
    select g.slug, g.name, count(*) as n, (array_agg(coalesce(p.display_name, p.username) order by o.created_at))[1:3] as who
    from mine m join game_entries o on o.game_id = m.game_id and o.created_at > m.created_at
    join follows f on f.follower_id = o.user_id and f.following_id = uid
    join profiles p on p.id = o.user_id join games g on g.id = m.game_id
    where m.review is not null or m.rating >= 8
    group by g.slug, g.name
  ),
  months as (
    select mg.month, g.slug, g.name, (select count(*) from monthly_joins x where x.month = mg.month) as n
    from monthly_joins j join monthly_games mg on mg.month = j.month join games g on g.id = mg.game_id
    join mine m on m.game_id = mg.game_id
    where j.user_id = uid and m.status = 'zerado' and date_trunc('month', m.finished_at)::date = mg.month
  ),
  launch as (
    select g.slug, g.name, m.finished_at from mine m join games g on g.id = m.game_id
    where m.status = 'zerado' and g.released_at is not null and m.finished_at between g.released_at and g.released_at + 7
  )
  select jsonb_build_object(
    'first', (select jsonb_agg(x) from (select * from first_rated where n > 0 order by n desc, name limit 2) x),
    'pulled', (select jsonb_agg(x) from (select * from pulled order by n desc, name limit 2) x),
    'months', (select jsonb_agg(x) from (select * from months order by month desc limit 12) x),
    'launch', (select jsonb_agg(x) from (select * from launch order by finished_at desc limit 2) x)
  );
$$;

-- ---------- Permissões da API (as regras acima continuam decidindo quem pode o quê) ----------
grant select on public.steam_progress, public.monthly_games, public.monthly_joins to anon, authenticated;
grant select on public.site_admins to authenticated;
grant insert, delete on public.monthly_joins to authenticated;
grant select, insert, update on public.notice_state to authenticated;
grant all on public.steam_progress, public.monthly_games, public.monthly_joins, public.site_admins, public.notice_state to service_role;
revoke execute on function public.my_notices(int), public.my_notice_count() from public, anon;
grant execute on function public.my_notices(int), public.my_notice_count() to authenticated;
grant execute on function public.user_feats(uuid) to anon, authenticated;
