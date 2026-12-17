/**
 * Catálogo ÚNICO de tarefas sugeridas, por categoria, e as regras do onboarding.
 * Sem React e sem banco: é a base também para "Adicionar tarefas de um modelo".
 * A chave de cada tarefa (`key`) é gravada em tasks.template_key.
 */
import { addDays, toLocalYmd, type Task } from "./recurrence";
import type { NewTask } from "./tasks-api";

/* ------------------------------------------------------------------ perfil (passo 1) */

export type ProfileFlag =
  | "quintal"
  | "apartamento"
  | "acompanhado"
  | "sozinho"
  | "cozinha"
  | "lavaloucas"
  | "plantas"
  | "gatos"
  | "cachorro";

export type ProfileCard = { flag: ProfileFlag; emoji: string; label: string; hint: string };
export type ProfileBlock = { id: string; title: string; cards: ProfileCard[] };

export const PROFILE_BLOCKS: ProfileBlock[] = [
  {
    id: "espaco",
    title: "Espaço e moradores",
    cards: [
      { flag: "quintal", emoji: "🏠", label: "Casa com quintal", hint: "Já sugere lavar o quintal" },
      { flag: "apartamento", emoji: "🏢", label: "Apartamento", hint: "Lista sem quintal, mais enxuta" },
      { flag: "acompanhado", emoji: "👥", label: "Moro acompanhado", hint: "Rotina pensada para dividir" },
      { flag: "sozinho", emoji: "🧑", label: "Moro sozinho(a)", hint: "Rotina leve, no seu ritmo" },
    ],
  },
  {
    id: "rotina",
    title: "Rotina e companheiros",
    cards: [
      { flag: "cozinha", emoji: "🍳", label: "Cozinho bastante", hint: "Sugere limpar fogão e bancada" },
      { flag: "lavaloucas", emoji: "🍽️", label: "Tenho lava-louças", hint: "Sugere esvaziar a lava-louças" },
      { flag: "plantas", emoji: "🪴", label: "Tenho plantas", hint: "Sugere regar as plantas" },
      { flag: "gatos", emoji: "🐱", label: "Tenho gatos", hint: "Caixa de areia e água fresca" },
      { flag: "cachorro", emoji: "🐶", label: "Tenho cachorro", hint: "Sugere lavar os potes" },
    ],
  },
];

/** Pares mutuamente exclusivos: marcar um desmarca o outro. */
const EXCLUSIVE: ProfileFlag[][] = [
  ["quintal", "apartamento"],
  ["acompanhado", "sozinho"],
];

export function toggleFlag(selected: ProfileFlag[], flag: ProfileFlag): ProfileFlag[] {
  if (selected.includes(flag)) return selected.filter((f) => f !== flag);
  const partners = EXCLUSIVE.find((g) => g.includes(flag))?.filter((f) => f !== flag) ?? [];
  return [...selected.filter((f) => !partners.includes(f)), flag];
}

/* ------------------------------------------------------------------ catálogo */

export type CatalogTask = {
  key: string; // template_key (único)
  emoji: string;
  title: string;
  interval: number; // frequência padrão, em dias
  micro: string | null; // chave das mensagens divertidas (microcopy.ts)
  /** true = sempre vem ativada; um perfil = vem ativada quando esse perfil é marcado */
  preOn?: true | ProfileFlag;
};

export type CatalogCategory = {
  id: string;
  emoji: string;
  label: string;
  /** perfis que "ligam" esta categoria: ela sobe para o topo e abre sozinha */
  triggers: ProfileFlag[];
  tasks: CatalogTask[];
};

export const CATALOG: CatalogCategory[] = [
  {
    id: "essenciais",
    emoji: "🏠",
    label: "Essenciais da Casa",
    triggers: [],
    tasks: [
      { key: "lixo", emoji: "🗑️", title: "Tirar o lixo", interval: 3, micro: "lixo", preOn: true },
      { key: "reciclavel", emoji: "♻️", title: "Levar o reciclável", interval: 7, micro: "reciclavel" },
      { key: "varrer", emoji: "🧹", title: "Varrer / aspirar a casa", interval: 4, micro: null, preOn: true },
      { key: "pano_chao", emoji: "🧽", title: "Passar pano no chão", interval: 7, micro: null },
      { key: "poeira", emoji: "🪟", title: "Tirar poeira de móveis e telas", interval: 7, micro: null },
    ],
  },
  {
    id: "banheiro_roupas",
    emoji: "🧺",
    label: "Banheiro & Roupas",
    triggers: [],
    tasks: [
      { key: "banheiro", emoji: "🚿", title: "Limpar o banheiro", interval: 7, micro: "banheiro", preOn: true },
      { key: "lencol", emoji: "🧺", title: "Trocar lençóis", interval: 14, micro: "lencol", preOn: true },
      { key: "toalhas", emoji: "🛁", title: "Trocar toalhas de banho", interval: 7, micro: null },
      { key: "filtro_maquina", emoji: "🫧", title: "Limpar filtro da máquina de lavar", interval: 30, micro: null },
    ],
  },
  {
    id: "cozinha",
    emoji: "🍳",
    label: "Cozinha",
    triggers: ["cozinha", "lavaloucas"],
    tasks: [
      { key: "lavaloucas_esvaziar", emoji: "🍽️", title: "Esvaziar a lava-louças", interval: 2, micro: "lava_loucas", preOn: "lavaloucas" },
      { key: "lavaloucas_filtro", emoji: "✨", title: "Limpar filtro/ciclo da lava-louças", interval: 30, micro: null },
      { key: "fogao_bancada", emoji: "🔥", title: "Limpar fogão e bancada", interval: 3, micro: null, preOn: "cozinha" },
      { key: "geladeira_validade", emoji: "🧊", title: "Revisar validades da geladeira", interval: 14, micro: "geladeira" },
      { key: "esponja_panos", emoji: "🧽", title: "Trocar esponja e panos de pia", interval: 7, micro: null },
    ],
  },
  {
    id: "gatos",
    emoji: "🐈",
    label: "Gatos",
    triggers: ["gatos"],
    tasks: [
      { key: "gato_caixa", emoji: "🐈", title: "Limpar caixa de areia", interval: 2, micro: "gatos_areia", preOn: "gatos" },
      { key: "gato_agua", emoji: "💧", title: "Trocar água do bebedouro", interval: 3, micro: "gatos_agua", preOn: "gatos" },
      { key: "gato_comedouros", emoji: "🥣", title: "Lavar comedouros", interval: 3, micro: "gatos_geral" },
      { key: "gato_pelos", emoji: "🛋️", title: "Tirar pelos do sofá / arranhador", interval: 7, micro: "gatos_geral" },
    ],
  },
  {
    id: "cachorro",
    emoji: "🐕",
    label: "Cachorro",
    triggers: ["cachorro"],
    tasks: [
      { key: "cao_potes", emoji: "🐕", title: "Lavar potes de água e ração", interval: 2, micro: "cachorro", preOn: "cachorro" },
      { key: "cao_caminha", emoji: "🧸", title: "Lavar caminha / brinquedos", interval: 14, micro: "cachorro" },
    ],
  },
  {
    id: "plantas_quintal",
    emoji: "🪴",
    label: "Plantas & Quintal",
    triggers: ["plantas", "quintal"],
    tasks: [
      { key: "planta_regar", emoji: "🪴", title: "Regar as plantas", interval: 3, micro: "plantas", preOn: "plantas" },
      { key: "planta_folhas", emoji: "🍂", title: "Tirar folhas secas / podar", interval: 14, micro: "plantas" },
      { key: "quintal_lavar", emoji: "🏡", title: "Lavar quintal / varanda", interval: 14, micro: null, preOn: "quintal" },
      { key: "quintal_ralos", emoji: "🕳️", title: "Limpar ralos externos / calhas", interval: 30, micro: null },
    ],
  },
];

/* ------------------------------------------------------------------ rascunho (passo 2) */

export type DraftItem = {
  key: string;
  categoryId: string;
  emoji: string;
  title: string;
  interval: number;
  micro: string | null;
  /** será criada ao "Começar" (só vale para itens que a casa ainda não tem) */
  active: boolean;
  /** a casa já tem esta tarefa (mesmo template_key ou mesmo título normalizado) */
  existing: { isActive: boolean } | null;
};

export type Draft = {
  items: DraftItem[];
  /** ids das categorias na ordem de exibição (as ligadas ao perfil primeiro) */
  order: string[];
  /** categorias que começam abertas */
  open: string[];
  /** quantas pré-ativadas foram desligadas para caber no limite do plano */
  trimmed: number;
};

/** "Lavar  a LOUÇA!" → "lavar a louca" (sem acento, caixa e pontuação) */
export function normalizeTitle(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function categoryOrder(selected: ProfileFlag[]): { order: string[]; linked: string[] } {
  const isLinked = (c: CatalogCategory) => c.triggers.some((f) => selected.includes(f));
  const linked = CATALOG.filter(isLinked).map((c) => c.id);
  const rest = CATALOG.filter((c) => !isLinked(c)).map((c) => c.id);
  return { order: [...linked, ...rest], linked };
}

/** Quais tarefas do catálogo a casa já tem (por template_key ou título normalizado). */
function findExisting(houseTasks: Task[]) {
  const byKey = new Map<string, Task[]>();
  const byTitle = new Map<string, Task[]>();
  for (const t of houseTasks) {
    if (t.template_key) byKey.set(t.template_key, [...(byKey.get(t.template_key) ?? []), t]);
    const n = normalizeTitle(t.title);
    byTitle.set(n, [...(byTitle.get(n) ?? []), t]);
  }
  return (task: CatalogTask): { isActive: boolean } | null => {
    const hits = [...(byKey.get(task.key) ?? []), ...(byTitle.get(normalizeTitle(task.title)) ?? [])];
    return hits.length ? { isActive: hits.some((t) => t.is_active) } : null;
  };
}

/**
 * Monta o rascunho do passo 2: pré-ativa conforme o perfil, marca o que a casa já tem
 * e desliga o excedente para nunca passar das vagas do plano (`capacity`).
 */
export function buildDraft(selected: ProfileFlag[], houseTasks: Task[], capacity: number): Draft {
  const { order, linked } = categoryOrder(selected);
  const existing = findExisting(houseTasks);
  const items: DraftItem[] = [];
  for (const id of order) {
    const cat = CATALOG.find((c) => c.id === id)!;
    for (const t of cat.tasks) {
      const have = existing(t);
      const wantsOn = t.preOn === true || (t.preOn !== undefined && selected.includes(t.preOn));
      items.push({
        key: t.key,
        categoryId: cat.id,
        emoji: t.emoji,
        title: t.title,
        interval: t.interval,
        micro: t.micro,
        active: wantsOn && !have,
        existing: have,
      });
    }
  }
  let used = 0;
  let trimmed = 0;
  for (const it of items) {
    if (!it.active) continue;
    if (used >= capacity) {
      it.active = false;
      trimmed += 1;
    } else used += 1;
  }
  // sem perfil ligando nenhuma categoria, abre só a primeira (evita uma tela toda fechada)
  return { items, order, open: linked.length ? linked : [CATALOG[0].id], trimmed };
}

/** Itens novos que serão criados. */
export const newActive = (items: DraftItem[]) => items.filter((i) => !i.existing && i.active);

/** "2 ativas de 5": o que será ativo na casa (já existentes ativas + novas marcadas) em cada categoria. */
export function categoryCounts(items: DraftItem[], categoryId: string) {
  const inCat = items.filter((i) => i.categoryId === categoryId);
  const active = inCat.filter((i) => (i.existing ? i.existing.isActive : i.active)).length;
  return { active, total: inCat.length };
}

/**
 * Linhas para INSERT em public.tasks (só colunas que o papel `authenticated` pode gravar).
 * Escalona o 1º vencimento (hoje, amanhã, depois…); o banco ainda limita a [hoje, hoje + ciclo].
 */
export function draftToRows(items: DraftItem[], timeZone: string): Omit<NewTask, "household_id">[] {
  const today = toLocalYmd(new Date(), timeZone);
  return newActive(items).map((i, idx) => ({
    title: i.title,
    emoji: i.emoji,
    category: i.categoryId,
    micro_key: i.micro,
    template_key: i.key,
    interval_days: i.interval,
    is_active: true,
    next_due_on: addDays(today, Math.min(idx % 3, i.interval)),
  }));
}
