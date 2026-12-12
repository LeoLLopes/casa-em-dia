-- OPCIONAL: só rode se você JÁ executou uma versão anterior da migration e quer recomeçar do zero.
-- Apaga as tabelas do Casa em Dia (e os dados delas). Não mexe em auth.users.
drop trigger if exists on_auth_user_created on auth.users;

drop table if exists public.push_subscriptions, public.task_logs, public.tasks,
  public.household_members, public.households, public.profiles, public.plan_limits cascade;

drop function if exists
  public.handle_new_user(), public.is_household_member(uuid), public.is_household_owner(uuid),
  public.household_today(uuid), public.task_logs_before_insert(), public.task_logs_after_insert(),
  public.task_logs_after_delete(), public.tasks_before_insert(), public.enforce_task_limit(),
  public.enforce_member_limit(), public.create_household(text, text, text[]),
  public.join_household(text), public.household_health(uuid), public.guard_households_columns(),
  public.guard_tasks_columns(), public.check_household_timezone();

drop type if exists public.household_plan, public.member_role;
