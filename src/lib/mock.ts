import { addDays, toLocalYmd, type Member, type Task } from "./recurrence";

export const DEMO_TZ = "America/Sao_Paulo";
export const DEMO_USER = "u-voce";

export const demoMembers: Member[] = [
  { user_id: DEMO_USER, display_name: "Você", avatar_emoji: "🙂" },
  { user_id: "u-marina", display_name: "Marina", avatar_emoji: "🌿" },
];

const today = toLocalYmd(new Date(), DEMO_TZ);
const ago = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

const base = {
  household_id: "demo",
  is_active: true,
} as const;

export const demoTasks: Task[] = [
  { ...base, id: "1", title: "Limpar caixa de areia", emoji: "🐈", category: "gatos", micro_key: "gatos_areia",
    interval_days: 2, last_done_at: ago(3), last_done_by: "u-marina", next_due_on: addDays(today, -1) },
  { ...base, id: "2", title: "Tirar o lixo", emoji: "🗑️", category: "lixo", micro_key: "lixo",
    interval_days: 3, last_done_at: ago(3), last_done_by: DEMO_USER, next_due_on: today },
  { ...base, id: "3", title: "Trocar água do bebedouro", emoji: "💧", category: "gatos", micro_key: "gatos_agua",
    interval_days: 7, last_done_at: ago(6), last_done_by: "u-marina", next_due_on: addDays(today, 1) },
  { ...base, id: "4", title: "Esvaziar a lava-louças", emoji: "🍽️", category: "cozinha", micro_key: "lava_loucas",
    interval_days: 1, last_done_at: ago(0), last_done_by: DEMO_USER, next_due_on: addDays(today, 1) },
  { ...base, id: "5", title: "Trocar lençóis", emoji: "🛏️", category: "casa", micro_key: "lencol",
    interval_days: 14, last_done_at: ago(4), last_done_by: DEMO_USER, next_due_on: addDays(today, 10) },
  { ...base, id: "6", title: "Regar as plantas", emoji: "🪴", category: "casa", micro_key: "plantas",
    interval_days: 4, last_done_at: ago(1), last_done_by: "u-marina", next_due_on: addDays(today, 3) },
];
