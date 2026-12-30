-- SAVEPOINT — ATUALIZAÇÃO 03b: impede forjar molduras/temas exclusivos e trocar o @ direto pela API.
create or replace function public.protect_profile()
returns trigger language plpgsql security definer set search_path = public as $$
declare s json; ok boolean;
begin
  if auth.uid() is null then return new; end if; -- servidor e painel
  new.username := old.username;
  if new.avatar_frame is not distinct from old.avatar_frame and new.profile_theme = old.profile_theme then return new; end if;
  s := public.user_stats(new.id);
  if new.avatar_frame is distinct from old.avatar_frame and new.avatar_frame is not null then
    ok := case new.avatar_frame
      when 'critico' then (s->>'reviews')::int >= 10
      when 'voz' then (s->>'likes_received')::int >= 25
      when 'mentor' then (s->>'best_answers')::int >= 5
      when 'platina' then (s->>'platinums')::int >= 1
      when 'lenda' then (s->>'reviews')::int >= 50
      else false end;
    if not ok then new.avatar_frame := old.avatar_frame; end if;
  end if;
  if new.profile_theme <> old.profile_theme then
    ok := case new.profile_theme
      when 'ouro' then (s->>'reviews')::int >= 10
      when 'neon' then (s->>'best_answers')::int >= 5
      when 'platina' then (s->>'platinums')::int >= 1
      else true end;
    if not ok then new.profile_theme := old.profile_theme; end if;
  end if;
  return new;
end; $$;
revoke execute on function public.protect_profile() from public, anon, authenticated;
drop trigger if exists protect_profile on public.profiles;
create trigger protect_profile before update on public.profiles for each row execute function public.protect_profile();
