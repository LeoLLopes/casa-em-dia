// Recorrência dinâmica: o ciclo reinicia a partir de quando a tarefa foi REALMENTE feita.
// Este módulo espelha os triggers de task_logs no Postgres (fonte da verdade = banco).
// Serve para: UI otimista, status humano ("vence em 5 dias") e ordenação.

export type Task = {
  id: string;
  household_id: string;
  title: string;
  emoji: string;
  category: string;
  micro_key: string | null;
  interval_days: number;
  is_active: boolean;
  /** origem no catálogo (ex.: "gato_caixa"); tarefas antigas ou criadas à mão podem não ter */
  template_key?: string | null;
  last_done_at: string | null; // ISO
  last_done_by: string | null; // user id
  next_due_on: string; // 'YYYY-MM-DD' no fuso da casa
};

export type Member = { user_id: string; display_name: string; avatar_emoji: string };

export type Level = "ok" | "soon" | "due" | "late";

export type TaskStatus = {
  level: Level;
  /** dias até o vencimento (negativo = atrasada) */
  daysLeft: number;
  /** texto humano pronto para a UI */
  label: string;
  /** 0 → ciclo acabou de começar · 1 → venceu (usado no anel do botão) */
  progress: number;
};

const DAY_MS = 86_400_000;

/** 'YYYY-MM-DD' de um instante, no fuso informado */
export function toLocalYmd(date: Date | string, timeZone: string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  // en-CA formata como YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

const ymdToUtc = (ymd: string) => {
  const [y, m, d] = ymd.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

export function addDays(ymd: string, days: number): string {
  return new Date(ymdToUtc(ymd) + days * DAY_MS).toISOString().slice(0, 10);
}

export function diffDays(a: string, b: string): number {
  return Math.round((ymdToUtc(a) - ymdToUtc(b)) / DAY_MS);
}

/**
 * Núcleo da recorrência dinâmica.
 * next_due_on = data local de done_at + interval_days
 * (idêntico ao trigger task_logs_after_insert).
 */
export function computeNextDue(
  doneAt: Date | string,
  intervalDays: number,
  timeZone: string,
): string {
  return addDays(toLocalYmd(doneAt, timeZone), intervalDays);
}

/**
 * Aplica um novo log à tarefa (UI otimista).
 * Regra do banco: logs retroativos mais antigos que o último são ignorados.
 */
export function applyLog(
  task: Task,
  log: { doneAt: Date; doneBy: string },
  timeZone: string,
): Task {
  if (task.last_done_at && log.doneAt.getTime() < new Date(task.last_done_at).getTime()) {
    return task;
  }
  return {
    ...task,
    last_done_at: log.doneAt.toISOString(),
    last_done_by: log.doneBy,
    next_due_on: computeNextDue(log.doneAt, task.interval_days, timeZone),
  };
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export function getTaskStatus(task: Task, timeZone: string, now = new Date()): TaskStatus {
  const today = toLocalYmd(now, timeZone);
  const daysLeft = diffDays(task.next_due_on, today);
  const progress = Math.min(1, Math.max(0, (task.interval_days - daysLeft) / task.interval_days));

  if (daysLeft < 0) {
    const n = Math.abs(daysLeft);
    return {
      level: "late",
      daysLeft,
      progress: 1,
      label: `Atrasada há ${n} ${plural(n, "dia", "dias")}`,
    };
  }
  if (daysLeft === 0) {
    return { level: "due", daysLeft, progress: 1, label: "Atenção • vence hoje" };
  }
  // Ciclos curtos (1-2 dias) vencendo amanhã são o normal: não pintam de amarelo.
  if (daysLeft === 1 && task.interval_days >= 3) {
    return { level: "soon", daysLeft, progress, label: "Atenção • vence amanhã" };
  }
  return {
    level: "ok",
    daysLeft,
    progress,
    label:
      daysLeft === 1 ? "Em dia • vence amanhã" : `Em dia • vence em ${daysLeft} dias`,
  };
}

/** "hoje", "ontem", "há 3 dias" */
export function relativeDay(iso: string, timeZone: string, now = new Date()): string {
  const n = diffDays(toLocalYmd(now, timeZone), toLocalYmd(iso, timeZone));
  if (n <= 0) return "hoje";
  if (n === 1) return "ontem";
  return `há ${n} dias`;
}

const LEVEL_RANK: Record<Level, number> = { late: 0, due: 1, soon: 2, ok: 3 };

/** Mais urgente primeiro; empate: vencimento mais próximo, depois título */
export function compareTasks(a: Task, b: Task, timeZone: string, now = new Date()): number {
  const sa = getTaskStatus(a, timeZone, now);
  const sb = getTaskStatus(b, timeZone, now);
  return (
    LEVEL_RANK[sa.level] - LEVEL_RANK[sb.level] ||
    sa.daysLeft - sb.daysLeft ||
    a.title.localeCompare(b.title, "pt-BR")
  );
}
