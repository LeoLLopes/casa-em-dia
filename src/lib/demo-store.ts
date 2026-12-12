"use client";

// Estado em memória compartilhado entre as telas (somente dados fictícios).
// Sobrevive à navegação entre rotas; um reload completo volta ao estado inicial.

import { useSyncExternalStore } from "react";
import { DEMO_TZ, demoMembers, demoTasks } from "./mock";
import { getTaskStatus, type Member, type Task } from "./recurrence";

export const FREE_LIMITS = { tasks: 12, members: 3 } as const;
export const PLUS_LIMITS = { tasks: 200, members: 12 } as const;
export const INVITE_CODE = "a1b2c3d4e5";
export const HOUSE_NAME = "Casa da Marina";
export const STREAK_DAYS: number = 4;

export type LogEntry = { id: string; by: string; taskTitle: string; when: string };
type ToastState = { id: number; text: string } | null;
type State = {
  tasks: Task[];
  members: Member[];
  logs: LogEntry[];
  weekDone: number;
  toast: ToastState;
};

const initial = (): State => ({
  tasks: demoTasks,
  members: demoMembers,
  logs: [
    { id: "l1", by: "Você", taskTitle: "Esvaziar a lava-louças", when: "hoje" },
    { id: "l2", by: "Marina", taskTitle: "Regar as plantas", when: "ontem" },
    { id: "l3", by: "Marina", taskTitle: "Limpar caixa de areia", when: "há 3 dias" },
    { id: "l4", by: "Você", taskTitle: "Tirar o lixo", when: "há 3 dias" },
    { id: "l5", by: "Você", taskTitle: "Trocar lençóis", when: "há 4 dias" },
    { id: "l6", by: "Marina", taskTitle: "Trocar água do bebedouro", when: "há 6 dias" },
  ],
  weekDone: 18,
  toast: null,
});

let state: State = initial();
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export const store = {
  getState: () => state,
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  reset: () => {
    set(initial());
    set({ toast: { id: Date.now(), text: "Demo reiniciada" } });
  },
  replaceTasks: (tasks: Task[]) => set({ tasks }),
  addTask: (task: Task) => set({ tasks: [...state.tasks, task] }),
  updateTask: (id: string, patch: Partial<Task>) =>
    set({ tasks: state.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }),
  removeTask: (id: string) => set({ tasks: state.tasks.filter((t) => t.id !== id) }),
  addMember: (m: Member) => set({ members: [...state.members, m] }),
  showToast: (text: string) => set({ toast: { id: Date.now(), text } }),
  clearToast: (id: number) => {
    if (state.toast?.id === id) set({ toast: null });
  },
};

export function useDemo(): State {
  return useSyncExternalStore(store.subscribe, store.getState, store.getState);
}

/* ---- derivados ---- */
export const activeTasks = (tasks: Task[]) => tasks.filter((t) => t.is_active);

/** % das tarefas ativas que NÃO estão atrasadas (mesma regra da função household_health) */
export function houseHealth(tasks: Task[], timeZone: string = DEMO_TZ): number {
  const a = activeTasks(tasks);
  if (!a.length) return 100;
  const onTime = a.filter((t) => getTaskStatus(t, timeZone).level !== "late").length;
  return Math.round((onTime / a.length) * 100);
}

export const healthColor = (h: number) =>
  h >= 80 ? "var(--ok-ring)" : h >= 50 ? "var(--soon-ring)" : "var(--late-ring)";
