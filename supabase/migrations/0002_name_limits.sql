-- =====================================================================
-- Casa em Dia · Migration 0002 (OPCIONAL, recomendada)
-- Limita nomes a 1–60 caracteres também no banco (o app já valida; isto protege
-- contra quem chama a API direto). Rode uma única vez, depois da 0001.
-- =====================================================================

-- 1) O cadastro automático do perfil passa a truncar em 60 caracteres.
--    (Sem isto, um e-mail com mais de 60 caracteres antes do @ derrubaria o cadastro
--     assim que a constraint abaixo existir.)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_name text;
begin
  v_name := left(btrim(coalesce(new.raw_user_meta_data->>'full_name', '')), 60);
  if v_name = '' then
    v_name := left(btrim(split_part(coalesce(new.email, ''), '@', 1)), 60);
  end if;
  if v_name = '' then v_name := 'Morador'; end if;

  insert into public.profiles (id, display_name) values (new.id, v_name);
  return new;
end $$;

-- 2) NOT VALID: vale para toda escrita nova, sem reprovar linhas antigas.
alter table public.profiles
  add constraint profiles_display_name_len check (char_length(display_name) between 1 and 60) not valid;
alter table public.households
  add constraint households_name_len check (char_length(name) between 1 and 60) not valid;
