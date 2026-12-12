import type { SupabaseClient } from "@supabase/supabase-js";
import { DataError, raise } from "./house/errors";
import { TASK_COLUMNS } from "./house/queries";
import type { Task } from "./recurrence";

/** Colunas que o papel `authenticated` pode informar no INSERT (ver blindagem da migration). */
export type NewTask = {
  household_id: string;
  title: string;
  emoji: string;
  category: string;
  micro_key: string | null;
  template_key: string | null;
  interval_days: number;
  is_active: boolean;
  next_due_on: string; // 'YYYY-MM-DD' local da casa; o banco limita a [hoje, hoje + ciclo]
};

/** Colunas que o papel `authenticated` pode alterar no UPDATE. */
export type TaskPatch = Partial<Pick<Task, "title" | "emoji" | "category" | "micro_key" | "interval_days" | "is_active">>;

/**
 * Registra um "Feito". O banco faz o resto:
 *  - before insert: define household_id a partir da tarefa
 *  - after insert: recalcula last_done_at, last_done_by e next_due_on
 * Sem `doneAt`, vale o relógio do SERVIDOR (imune a relógio de celular errado).
 */
export async function registerTaskLog(
  supabase: SupabaseClient,
  task: Pick<Task, "id">,
  opts: { doneAt?: Date; note?: string } = {},
) {
  const row: { task_id: string; done_at?: string; note: string | null } = {
    task_id: task.id,
    note: opts.note ?? null,
  };
  if (opts.doneAt) row.done_at = opts.doneAt.toISOString();
  const { data, error } = await supabase.from("task_logs").insert(row).select("id, done_at").single();
  if (error) raise(error);
  return data as { id: string; done_at: string };
}

/** Desfazer: a RLS só deixa o autor apagar o próprio log nos primeiros 10 minutos. */
export async function undoTaskLog(supabase: SupabaseClient, logId: string) {
  const { data, error } = await supabase.from("task_logs").delete().eq("id", logId).select("id");
  if (error) raise(error);
  if (!data?.length) throw new DataError("undo_window_expired", { code: "not_found" });
}

/** Insere várias tarefas numa única requisição (tudo ou nada). */
export async function insertTasks(supabase: SupabaseClient, rows: NewTask[]): Promise<Task[]> {
  if (!rows.length) return [];
  const { data, error } = await supabase.from("tasks").insert(rows).select(TASK_COLUMNS);
  if (error) raise(error);
  return (data ?? []) as unknown as Task[];
}

export async function updateTask(supabase: SupabaseClient, id: string, patch: TaskPatch): Promise<Task> {
  const { data, error } = await supabase.from("tasks").update(patch).eq("id", id).select(TASK_COLUMNS);
  if (error) raise(error);
  if (!data?.length) throw new DataError("not_found", { code: "not_found" });
  return data[0] as unknown as Task;
}

export async function deleteTask(supabase: SupabaseClient, id: string) {
  const { data, error } = await supabase.from("tasks").delete().eq("id", id).select("id");
  if (error) raise(error);
  if (!data?.length) throw new DataError("not_found", { code: "not_found" });
}
