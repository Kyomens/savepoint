-- SAVEPOINT — ATUALIZAÇÃO 03 (pode rodar mais de uma vez; não apaga dados)

-- 1) Data em que a pessoa zerou o jogo
do $$ begin
  if not exists (select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'game_entries' and column_name = 'finished_at') then
    alter table public.game_entries add column finished_at date;
    -- melhor estimativa para os jogos já zerados
    update public.game_entries set finished_at = (updated_at at time zone 'America/Sao_Paulo')::date where status = 'zerado';
  end if;
end $$;
