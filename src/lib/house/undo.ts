import type { Task } from "../recurrence";
import type { ActivityEntry } from "./queries";

/**
 * O banco aceita desfazer o PRÓPRIO check por 10 minutos (policy logs_undo).
 * Margem de 15 s para não oferecer um "desfazer" que o servidor vai recusar.
 */
export const UNDO_WINDOW_MS = 10 * 60_000 - 15_000;

/**
 * taskId → logId dos checks que a pessoa pode desfazer agora: o último check da tarefa foi dela,
 * está nos logs recentes e ainda está dentro da janela. Derivado do banco, então vale também depois de F5.
 */
export function undoableLogs(
  tasks: Task[],
  activity: ActivityEntry[],
  userId: string,
  now: number,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of tasks) {
    if (t.last_done_by !== userId || !t.last_done_at) continue;
    const lastAt = Date.parse(t.last_done_at);
    const log = activity.find((a) => a.task_id === t.id && a.done_by === userId && Date.parse(a.done_at) === lastAt);
    if (log && now - lastAt < UNDO_WINDOW_MS) out[t.id] = log.id;
  }
  return out;
}
