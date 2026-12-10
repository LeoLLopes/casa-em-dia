import type { SupabaseClient } from "@supabase/supabase-js";
import type { Task } from "./recurrence";

/**
 * Registra um "Feito". O banco faz o resto:
 *  - before insert: define household_id a partir da tarefa
 *  - after insert: recalcula next_due_on = data local(done_at) + interval_days
 * done_by usa auth.uid() por padrão (e a RLS exige que seja o próprio usuário).
 */
export async function registerTaskLog(
  supabase: SupabaseClient,
  task: Pick<Task, "id">,
  opts: { doneAt?: Date; note?: string } = {},
) {
  const { data, error } = await supabase
    .from("task_logs")
    .insert({
      task_id: task.id,
      done_at: (opts.doneAt ?? new Date()).toISOString(),
      note: opts.note ?? null,
    })
    .select("id, done_at")
    .single();

  if (error) throw new Error(error.message);
  return data as { id: string; done_at: string };
}

/** Desfazer: permitido ao autor por 10 minutos (política logs_undo) */
export async function undoTaskLog(supabase: SupabaseClient, logId: string) {
  const { error } = await supabase.from("task_logs").delete().eq("id", logId);
  if (error) throw new Error(error.message);
}
