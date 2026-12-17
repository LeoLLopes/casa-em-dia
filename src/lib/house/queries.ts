import type { SupabaseClient } from "@supabase/supabase-js";
import type { Member, Task } from "../recurrence";
import { logError, raise } from "./errors";

export const TASK_COLUMNS =
  "id, household_id, title, emoji, category, micro_key, template_key, interval_days, is_active, last_done_at, last_done_by, next_due_on";

export type Household = {
  id: string;
  name: string;
  timezone: string;
  plan: "free" | "plus";
  plan_expires_at: string | null;
  invite_code: string;
  role: "owner" | "member";
};
export type PlanLimits = { tasks: number; members: number };
export type ActivityEntry = { id: string; task_id: string; done_by: string | null; done_at: string };

// Reserva caso a tabela plan_limits não responda (mesmos valores da migration)
export const FALLBACK_LIMITS: Record<Household["plan"], PlanLimits> = {
  free: { tasks: 12, members: 3 },
  plus: { tasks: 200, members: 12 },
};

/** Casa mais antiga da qual o usuário é membro (null se ainda não tem). */
export async function fetchHousehold(supabase: SupabaseClient, userId: string): Promise<Household | null> {
  const { data, error } = await supabase
    .from("household_members")
    .select("role, households(id, name, timezone, plan, plan_expires_at, invite_code)")
    .eq("user_id", userId)
    .order("joined_at", { ascending: true })
    .limit(1);
  if (error) raise(error);
  const row = data?.[0] as { role: Household["role"]; households: unknown } | undefined;
  if (!row) return null;
  const h = (Array.isArray(row.households) ? row.households[0] : row.households) as Omit<Household, "role"> | undefined;
  return h ? { ...h, role: row.role } : null;
}

/** Todas as tarefas da casa (ativas e pausadas), em ordem estável. */
export async function fetchTasks(supabase: SupabaseClient, householdId: string): Promise<Task[]> {
  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_COLUMNS)
    .eq("household_id", householdId)
    .order("created_at", { ascending: true })
    .order("title", { ascending: true }) // tarefas de um mesmo lote têm o mesmo created_at
    .order("id", { ascending: true });
  if (error) raise(error);
  return (data ?? []) as unknown as Task[];
}

/** Moradores + perfil (nome e avatar). Dois passos: não há FK direta members → profiles. */
export async function fetchMembers(supabase: SupabaseClient, householdId: string): Promise<Member[]> {
  const { data: rows, error } = await supabase
    .from("household_members")
    .select("user_id")
    .eq("household_id", householdId)
    .order("joined_at", { ascending: true });
  if (error) raise(error);
  const ids = (rows ?? []).map((r) => r.user_id as string);
  if (!ids.length) return [];
  const { data: profiles, error: pErr } = await supabase
    .from("profiles")
    .select("id, display_name, avatar_emoji")
    .in("id", ids);
  if (pErr) raise(pErr);
  const byId = new Map((profiles ?? []).map((p) => [p.id as string, p]));
  return ids.map((id) => ({
    user_id: id,
    display_name: (byId.get(id)?.display_name as string | undefined) ?? "Morador",
    avatar_emoji: (byId.get(id)?.avatar_emoji as string | undefined) ?? "🙂",
  }));
}

/** Últimos checks da casa (atividade recente). */
export async function fetchActivity(supabase: SupabaseClient, householdId: string, limit = 20): Promise<ActivityEntry[]> {
  const { data, error } = await supabase
    .from("task_logs")
    .select("id, task_id, done_by, done_at")
    .eq("household_id", householdId)
    .order("done_at", { ascending: false })
    .limit(limit);
  if (error) raise(error);
  return (data ?? []) as unknown as ActivityEntry[];
}

/** Quantos checks a casa fez nos últimos 7 dias. */
export async function fetchWeekCount(supabase: SupabaseClient, householdId: string): Promise<number> {
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const { count, error } = await supabase
    .from("task_logs")
    .select("id", { count: "exact", head: true })
    .eq("household_id", householdId)
    .gte("done_at", since);
  if (error) raise(error);
  return count ?? 0;
}

/** Limites do plano vindos da tabela plan_limits. */
export async function fetchPlanLimits(supabase: SupabaseClient, plan: Household["plan"]): Promise<PlanLimits> {
  const { data, error } = await supabase
    .from("plan_limits")
    .select("max_active_tasks, max_members")
    .eq("plan", plan)
    .maybeSingle();
  if (error || !data) {
    if (error) logError("ler plan_limits (usando valores padrão)", error);
    return FALLBACK_LIMITS[plan];
  }
  return { tasks: data.max_active_tasks as number, members: data.max_members as number };
}
