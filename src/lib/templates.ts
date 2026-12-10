import { DEMO_TZ } from "./mock";
import { addDays, toLocalYmd, type Task } from "./recurrence";

export type ProfileKey = "gatos" | "cachorro" | "lava" | "junto";

export const PROFILES: { key: ProfileKey; emoji: string; label: string }[] = [
  { key: "gatos", emoji: "🐈", label: "Tenho gatos" },
  { key: "cachorro", emoji: "🐕", label: "Tenho cachorro" },
  { key: "lava", emoji: "🍽️", label: "Tenho lava-louças" },
  { key: "junto", emoji: "🏠", label: "Moro acompanhado" },
];

type Tpl = { emoji: string; title: string; interval: number; micro: string; category: string };

const BASE: Tpl[] = [{ emoji: "🗑️", title: "Tirar o lixo", interval: 3, micro: "lixo", category: "lixo" }];

const BY_PROFILE: Record<ProfileKey, Tpl[]> = {
  gatos: [
    { emoji: "🐈", title: "Limpar caixa de areia", interval: 2, micro: "gatos_areia", category: "gatos" },
    { emoji: "💧", title: "Trocar água do bebedouro", interval: 7, micro: "gatos_agua", category: "gatos" },
    { emoji: "🥣", title: "Lavar comedouros", interval: 3, micro: "gatos_geral", category: "gatos" },
  ],
  cachorro: [
    { emoji: "🐕", title: "Trocar água do pote", interval: 1, micro: "cachorro", category: "cachorro" },
    { emoji: "🛏️", title: "Lavar a caminha", interval: 14, micro: "cachorro", category: "cachorro" },
  ],
  lava: [
    { emoji: "🍽️", title: "Esvaziar a lava-louças", interval: 1, micro: "lava_loucas", category: "cozinha" },
    { emoji: "🧽", title: "Lavar a louça", interval: 1, micro: "louca", category: "cozinha" },
  ],
  junto: [
    { emoji: "♻️", title: "Levar o reciclável", interval: 7, micro: "reciclavel", category: "lixo" },
    { emoji: "🚿", title: "Limpar o banheiro", interval: 7, micro: "banheiro", category: "casa" },
    { emoji: "🧺", title: "Trocar lençóis", interval: 14, micro: "lencol", category: "casa" },
  ],
};

export type DraftItem = Tpl & { id: string; active: boolean };

/** Lista sugerida: rotina básica (lixo) + templates dos perfis escolhidos */
export function buildDraft(selected: ProfileKey[]): DraftItem[] {
  const order: ProfileKey[] = ["gatos", "cachorro", "lava", "junto"];
  return [...BASE, ...order.filter((k) => selected.includes(k)).flatMap((k) => BY_PROFILE[k])].map(
    (t, i) => ({ ...t, id: `draft-${i}`, active: true }),
  );
}

/** Converte o rascunho em tarefas, escalonando o 1º vencimento (hoje, amanhã, depois…) */
export function draftToTasks(items: DraftItem[]): Task[] {
  const today = toLocalYmd(new Date(), DEMO_TZ);
  const stamp = Date.now();
  return items
    .filter((i) => i.active)
    .map((i, idx) => ({
      id: `tpl-${stamp}-${idx}`,
      household_id: "demo",
      title: i.title,
      emoji: i.emoji,
      category: i.category,
      micro_key: i.micro,
      interval_days: i.interval,
      is_active: true,
      last_done_at: null,
      last_done_by: null,
      next_due_on: addDays(today, Math.min(idx % 3, i.interval)),
    }));
}
