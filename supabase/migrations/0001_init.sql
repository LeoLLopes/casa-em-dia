-- =====================================================================
-- Casa em Dia · Migration 0001 (versão 2: com blindagem de colunas)
-- Tabelas, recorrência dinâmica (trigger), RLS por household e limites de plano.
-- RODE UMA ÚNICA VEZ num projeto Supabase novo (SQL Editor → New query → Run).
-- v2 corrige: (a) plano burlável por UPDATE direto em households;
--             (b) recorrência burlável por UPDATE direto em tasks;
--             (c) created_at/household_id de task_logs editáveis pelo cliente;
--             (d) fuso horário inválido quebrando as contas de data.
-- =====================================================================

create extension if not exists pgcrypto;

create type public.household_plan as enum ('free', 'plus');
create type public.member_role    as enum ('owner', 'member');

-- ---------------------------------------------------------------------
-- Limites por plano (Freemium): ajuste aqui, sem mexer em código
-- ---------------------------------------------------------------------
create table public.plan_limits (
  plan             public.household_plan primary key,
  max_active_tasks int not null,
  max_members      int not null
);

insert into public.plan_limits (plan, max_active_tasks, max_members) values
  ('free',  12,  3),
  ('plus', 200, 12);

-- ---------------------------------------------------------------------
-- profiles (1:1 com auth.users)
-- ---------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Morador',
  avatar_emoji text not null default '🙂',
  created_at   timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1), 'Morador')
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- households
-- ---------------------------------------------------------------------
create table public.households (
  id              uuid primary key default gen_random_uuid(),
  name            text not null default 'Nossa casa',
  timezone        text not null default 'America/Sao_Paulo',
  plan            public.household_plan not null default 'free',
  plan_expires_at timestamptz,
  invite_code     text not null unique default encode(gen_random_bytes(5), 'hex'),
  profile_tags    text[] not null default '{}',   -- ex: {gatos, lava_loucas, acompanhado}
  created_by      uuid references auth.users(id) default auth.uid(),
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- household_members
-- ---------------------------------------------------------------------
create table public.household_members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         public.member_role not null default 'member',
  joined_at    timestamptz not null default now(),
  primary key (household_id, user_id)
);

create index household_members_user_idx on public.household_members (user_id);

-- ---------------------------------------------------------------------
-- tasks
--   last_done_at / last_done_by / next_due_on são desnormalizados e
--   mantidos EXCLUSIVAMENTE pelos triggers de task_logs (fonte da verdade).
-- ---------------------------------------------------------------------
create table public.tasks (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households(id) on delete cascade,
  title         text not null check (char_length(title) between 1 and 80),
  emoji         text not null default '🏠',
  category      text not null default 'casa',      -- gatos | cachorro | cozinha | lixo | casa
  micro_key     text,                               -- chave p/ mensagens divertidas (microcopy.ts)
  template_key  text,                               -- origem no onboarding
  interval_days int  not null check (interval_days between 1 and 365),
  is_active     boolean not null default true,
  last_done_at  timestamptz,
  last_done_by  uuid references auth.users(id) on delete set null,
  next_due_on   date,                               -- data local da casa (timezone do household)
  created_at    timestamptz not null default now()
);

create index tasks_household_idx on public.tasks (household_id, is_active, next_due_on);

-- ---------------------------------------------------------------------
-- task_logs (histórico imutável: cada "Feito" vira uma linha)
-- ---------------------------------------------------------------------
create table public.task_logs (
  id           uuid primary key default gen_random_uuid(),
  task_id      uuid not null references public.tasks(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  done_by      uuid default auth.uid() references auth.users(id) on delete set null,
  done_at      timestamptz not null default now(),   -- permite "fiz ontem" (retroativo)
  note         text check (char_length(note) <= 200),
  created_at   timestamptz not null default now()
);

create index task_logs_task_idx      on public.task_logs (task_id, done_at desc);
create index task_logs_household_idx on public.task_logs (household_id, done_at desc);

-- ---------------------------------------------------------------------
-- push_subscriptions (Web Push)
-- ---------------------------------------------------------------------
create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- FUNÇÕES AUXILIARES
-- =====================================================================

-- Evita recursão de RLS: consulta household_members como security definer.
create function public.is_household_member(hid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.household_members
    where household_id = hid and user_id = auth.uid()
  );
$$;

create function public.is_household_owner(hid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.household_members
    where household_id = hid and user_id = auth.uid() and role = 'owner'
  );
$$;

-- "Hoje" na timezone da casa
create function public.household_today(hid uuid) returns date
language sql stable security definer set search_path = public as $$
  select (now() at time zone h.timezone)::date from public.households h where h.id = hid;
$$;

-- =====================================================================
-- RECORRÊNCIA DINÂMICA
--   next_due_on = (data local de done_at) + interval_days
--   O ciclo recomeça do momento em que a tarefa foi REALMENTE feita.
-- =====================================================================

-- 1) Antes de inserir o log: herda household_id da tarefa (cliente não decide)
create function public.task_logs_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select household_id into new.household_id from public.tasks where id = new.task_id;
  if new.household_id is null then
    raise exception 'task_not_found' using errcode = 'P0002';
  end if;
  if new.done_at > now() + interval '5 minutes' then
    raise exception 'done_at_in_future' using errcode = '22023';
  end if;
  return new;
end $$;

create trigger task_logs_before_insert
  before insert on public.task_logs
  for each row execute function public.task_logs_before_insert();

-- 2) Depois de inserir: recalcula o ciclo (ignora logs retroativos mais antigos que o último)
create function public.task_logs_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_interval int;
  v_tz       text;
begin
  select t.interval_days, h.timezone into v_interval, v_tz
  from public.tasks t join public.households h on h.id = t.household_id
  where t.id = new.task_id;

  update public.tasks
     set last_done_at = new.done_at,
         last_done_by = new.done_by,
         next_due_on  = (new.done_at at time zone v_tz)::date + v_interval
   where id = new.task_id
     and (last_done_at is null or new.done_at >= last_done_at);

  return new;
end $$;

create trigger task_logs_after_insert
  after insert on public.task_logs
  for each row execute function public.task_logs_after_insert();

-- 3) Desfazer (delete do log): volta ao estado do último log restante
create function public.task_logs_after_delete() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_interval int;
  v_tz       text;
  v_last     record;
begin
  select t.interval_days, h.timezone into v_interval, v_tz
  from public.tasks t join public.households h on h.id = t.household_id
  where t.id = old.task_id;

  if not found then return old; end if;   -- tarefa já foi removida (cascade)

  select done_at, done_by into v_last
  from public.task_logs where task_id = old.task_id
  order by done_at desc limit 1;

  if found then
    update public.tasks
       set last_done_at = v_last.done_at,
           last_done_by = v_last.done_by,
           next_due_on  = (v_last.done_at at time zone v_tz)::date + v_interval
     where id = old.task_id;
  else
    update public.tasks
       set last_done_at = null,
           last_done_by = null,
           next_due_on  = (now() at time zone v_tz)::date
     where id = old.task_id;
  end if;
  return old;
end $$;

create trigger task_logs_after_delete
  after delete on public.task_logs
  for each row execute function public.task_logs_after_delete();

-- 4) Tarefa nova: sem data informada, vence hoje. O cliente pode escalonar o 1º vencimento
--    (templates), mas só dentro de [hoje, hoje + ciclo]. SECURITY INVOKER de propósito:
--    current_user precisa ser o papel real de quem chamou (authenticated/anon).
create function public.tasks_before_insert() returns trigger
language plpgsql set search_path = public as $$
declare v_today date := public.household_today(new.household_id);
begin
  if new.next_due_on is null then
    new.next_due_on := v_today;
  elsif current_user in ('anon', 'authenticated') then
    new.next_due_on := least(greatest(new.next_due_on, v_today), v_today + new.interval_days);
  end if;
  return new;
end $$;

create trigger tasks_before_insert
  before insert on public.tasks
  for each row execute function public.tasks_before_insert();

-- =====================================================================
-- LIMITES DO PLANO (Freemium)
-- =====================================================================
create function public.enforce_task_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_limit int;
  v_count int;
begin
  if new.is_active is not true then return new; end if;

  select pl.max_active_tasks into v_limit
  from public.households h join public.plan_limits pl on pl.plan = h.plan
  where h.id = new.household_id;

  select count(*) into v_count from public.tasks
  where household_id = new.household_id and is_active
    and (tg_op = 'INSERT' or id <> new.id);

  if v_count >= v_limit then
    raise exception 'plan_limit_tasks' using errcode = 'P0001',
      hint = format('Limite de %s tarefas ativas no plano atual', v_limit);
  end if;
  return new;
end $$;

create trigger tasks_enforce_limit
  before insert or update of is_active on public.tasks
  for each row execute function public.enforce_task_limit();

create function public.enforce_member_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_limit int;
  v_count int;
begin
  select pl.max_members into v_limit
  from public.households h join public.plan_limits pl on pl.plan = h.plan
  where h.id = new.household_id;

  select count(*) into v_count from public.household_members where household_id = new.household_id;

  if v_count >= v_limit then
    raise exception 'plan_limit_members' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger members_enforce_limit
  before insert on public.household_members
  for each row execute function public.enforce_member_limit();

-- =====================================================================
-- RPCs (security definer: o cliente nunca insere membros diretamente)
-- =====================================================================

-- Cria casa + vincula o usuário como owner
create function public.create_household(p_name text, p_timezone text default 'America/Sao_Paulo',
                                        p_tags text[] default '{}')
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_tz text := coalesce(nullif(trim(p_timezone), ''), 'America/Sao_Paulo');
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode = '28000'; end if;

  -- fuso inválido (ex.: navegador devolveu algo estranho) cai no padrão em vez de quebrar a casa
  if not exists (select 1 from pg_timezone_names where name = v_tz) then
    v_tz := 'America/Sao_Paulo';
  end if;

  insert into public.households (name, timezone, profile_tags, created_by)
  values (coalesce(nullif(trim(p_name), ''), 'Nossa casa'), v_tz, p_tags, auth.uid())
  returning id into v_id;

  insert into public.household_members (household_id, user_id, role)
  values (v_id, auth.uid(), 'owner');

  return v_id;
end $$;

-- Entra numa casa via link de convite: /convite/<invite_code>
create function public.join_household(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode = '28000'; end if;

  select id into v_id from public.households where invite_code = lower(trim(p_code));
  if v_id is null then raise exception 'invalid_invite' using errcode = 'P0002'; end if;

  insert into public.household_members (household_id, user_id)
  values (v_id, auth.uid())
  on conflict do nothing;

  return v_id;
end $$;

-- Saúde da Casa (%): fatia de tarefas ativas que NÃO estão atrasadas
create function public.household_health(p_household uuid) returns int
language sql stable security definer set search_path = public as $$
  select case when public.is_household_member(p_household) then
    coalesce(
      round(100.0 * count(*) filter (where t.next_due_on >= public.household_today(p_household))
            / nullif(count(*), 0))::int,
      100)
  end
  from public.tasks t
  where t.household_id = p_household and t.is_active;
$$;

grant execute on function public.create_household(text, text, text[]) to authenticated;
grant execute on function public.join_household(text)                 to authenticated;
grant execute on function public.household_health(uuid)               to authenticated;

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
alter table public.plan_limits        enable row level security;
alter table public.profiles           enable row level security;
alter table public.households         enable row level security;
alter table public.household_members  enable row level security;
alter table public.tasks              enable row level security;
alter table public.task_logs          enable row level security;
alter table public.push_subscriptions enable row level security;

-- plan_limits: leitura pública para usuários logados (paywall na UI)
create policy plan_limits_read on public.plan_limits
  for select to authenticated using (true);

-- profiles: eu mesmo + quem mora comigo
create policy profiles_select on public.profiles
  for select to authenticated using (
    id = auth.uid()
    or exists (
      select 1
      from public.household_members me
      join public.household_members other on other.household_id = me.household_id
      where me.user_id = auth.uid() and other.user_id = profiles.id
    )
  );
create policy profiles_update_own on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- households: membros leem; só owner edita; criação só via RPC
create policy households_select on public.households
  for select to authenticated using (public.is_household_member(id));
create policy households_update on public.households
  for update to authenticated
  using (public.is_household_owner(id)) with check (public.is_household_owner(id));
create policy households_delete on public.households
  for delete to authenticated using (public.is_household_owner(id));

-- household_members: membros veem a lista; sair da casa ou owner remove
create policy members_select on public.household_members
  for select to authenticated using (public.is_household_member(household_id));
create policy members_delete on public.household_members
  for delete to authenticated using (
    user_id = auth.uid() or public.is_household_owner(household_id)
  );

-- tasks: qualquer membro gerencia as tarefas da casa
create policy tasks_select on public.tasks
  for select to authenticated using (public.is_household_member(household_id));
create policy tasks_insert on public.tasks
  for insert to authenticated with check (public.is_household_member(household_id));
create policy tasks_update on public.tasks
  for update to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));
create policy tasks_delete on public.tasks
  for delete to authenticated using (public.is_household_member(household_id));

-- task_logs: membros leem; só registra em nome de si mesmo; desfaz o próprio em 10 min
create policy logs_select on public.task_logs
  for select to authenticated using (public.is_household_member(household_id));
create policy logs_insert on public.task_logs
  for insert to authenticated with check (
    done_by = auth.uid() and public.is_household_member(household_id)
  );
create policy logs_undo on public.task_logs
  for delete to authenticated using (
    done_by = auth.uid() and created_at > now() - interval '10 minutes'
  );

-- push_subscriptions: somente as minhas
create policy push_own on public.push_subscriptions
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- =====================================================================
-- BLINDAGEM: o cliente (anon/authenticated) NÃO escreve nas colunas "do sistema"
--   Camada 1 · privilégios por coluna: o PostgREST recusa o UPDATE (erro 42501)
--              antes mesmo de avaliar a RLS.
--   Camada 2 · triggers-guarda: se alguém reabrir um GRANT por engano, ainda bloqueia.
--   Quem PODE escrever nessas colunas: triggers SECURITY DEFINER de task_logs, as RPCs
--   (create_household / join_household) e o service_role (webhook de cobrança).
-- =====================================================================
revoke all on all tables in schema public from anon;

-- households: o cliente edita só nome, fuso e perfil. Nunca plan / plan_expires_at / invite_code.
revoke insert, update on public.households from authenticated;
grant  update (name, timezone, profile_tags) on public.households to authenticated;

-- tasks: no INSERT o cliente nunca informa last_done_*; no UPDATE nunca toca recorrência nem casa.
revoke insert, update on public.tasks from authenticated;
grant  insert (household_id, title, emoji, category, micro_key, template_key,
               interval_days, is_active, next_due_on) on public.tasks to authenticated;
grant  update (title, emoji, category, micro_key, interval_days, is_active) on public.tasks to authenticated;

-- task_logs: o cliente informa só tarefa, hora do feito e nota (household_id vem do trigger,
-- done_by do auth.uid(), created_at do relógio do servidor → a janela de "desfazer" não é forjável).
revoke insert on public.task_logs from authenticated;
grant  insert (task_id, done_at, note) on public.task_logs to authenticated;

-- Camada 2
create function public.guard_households_columns() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated') and (
        new.plan            is distinct from old.plan
     or new.plan_expires_at is distinct from old.plan_expires_at
     or new.invite_code     is distinct from old.invite_code
     or new.created_by      is distinct from old.created_by
     or new.id              is distinct from old.id) then
    raise exception 'column_locked' using errcode = '42501',
      hint = 'plan, plan_expires_at e invite_code só mudam pelo servidor';
  end if;
  return new;
end $$;

create trigger households_guard_columns
  before update on public.households
  for each row execute function public.guard_households_columns();

create function public.guard_tasks_columns() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      if new.last_done_at is not null or new.last_done_by is not null then
        raise exception 'column_locked' using errcode = '42501',
          hint = 'last_done_* só mudam via task_logs';
      end if;
    elsif new.last_done_at is distinct from old.last_done_at
       or new.last_done_by is distinct from old.last_done_by
       or new.next_due_on  is distinct from old.next_due_on
       or new.household_id is distinct from old.household_id then
      raise exception 'column_locked' using errcode = '42501',
        hint = 'recorrência só muda via task_logs';
    end if;
  end if;
  return new;
end $$;

create trigger tasks_guard_columns
  before insert or update on public.tasks
  for each row execute function public.guard_tasks_columns();

-- Fuso inválido quebraria "at time zone" e, com ele, TODO check da casa: valida em qualquer escrita.
create function public.check_household_timezone() returns trigger
language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from pg_timezone_names where name = new.timezone) then
    raise exception 'invalid_timezone' using errcode = '22023';
  end if;
  return new;
end $$;

create trigger households_check_timezone
  before insert or update of timezone on public.households
  for each row execute function public.check_household_timezone();

-- Funções: só usuário logado chama (anon e PUBLIC não).
revoke execute on function
  public.create_household(text, text, text[]), public.join_household(text),
  public.household_health(uuid), public.is_household_member(uuid),
  public.is_household_owner(uuid), public.household_today(uuid)
  from public, anon;
grant execute on function
  public.is_household_member(uuid), public.is_household_owner(uuid), public.household_today(uuid)
  to authenticated;

-- Realtime: moradores veem o "Feito" dos outros na hora
alter publication supabase_realtime add table public.tasks, public.task_logs;
