import type { NewTask } from "./tasks-api";
import { addDays, toLocalYmd } from "./recurrence";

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

/** origin: de qual template veio ("base", "gatos", …). Vai para tasks.template_key. */
export type DraftItem = Tpl & { id: string; active: boolean; origin: string };

/** Lista sugerida: rotina básica (lixo) + templates dos perfis escolhidos */
export function buildDraft(selected: ProfileKey[]): DraftItem[] {
  const order: ProfileKey[] = ["gatos", "cachorro", "lava", "junto"];
  const groups: [string, Tpl[]][] = [
    ["base", BASE],
    ...order.filter((k) => selected.includes(k)).map((k): [string, Tpl[]] => [k, BY_PROFILE[k]]),
  ];
  return groups
    .flatMap(([origin, list]) => list.map((t) => ({ ...t, origin })))
    .map((t, i) => ({ ...t, id: `draft-${i}`, active: true }));
}

/**
 * Linhas para INSERT em public.tasks (só colunas que o papel `authenticated` pode gravar).
 * Escalona o 1º vencimento (hoje, amanhã, depois…) para a lista não nascer toda vencida;
 * o banco ainda limita cada data a [hoje, hoje + ciclo].
 */
export function draftToRows(items: DraftItem[], timeZone: string): Omit<NewTask, "household_id">[] {
  const today = toLocalYmd(new Date(), timeZone);
  return items
    .filter((i) => i.active)
    .map((i, idx) => ({
      title: i.title,
      emoji: i.emoji,
      category: i.category,
      micro_key: i.micro,
      template_key: i.origin,
      interval_days: i.interval,
      is_active: true,
      next_due_on: addDays(today, Math.min(idx % 3, i.interval)),
    }));
}
