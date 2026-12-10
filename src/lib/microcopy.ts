// Mensagens de conclusão, por micro_key da tarefa.
// Regra de tom: leve, específico, nunca cobra, nunca julga.

const MESSAGES: Record<string, string[]> = {
  gatos_areia: [
    "Os gatos fingem que não ligam, mas agradecem!",
    "Caixa nova em folha. Reverência felina garantida.",
    "Missão cumprida. O nariz da casa também agradece.",
  ],
  gatos_agua: [
    "Água fresquinha servida. Eles vão beber só quando você não estiver olhando.",
    "Bebedouro renovado. Hidratação de gato: nível premium.",
  ],
  gatos_geral: [
    "Mais um ponto para o time dos bigodes.",
    "Os gatos aprovam. Em silêncio, como sempre.",
  ],
  cachorro: [
    "Rabinho abanando em 3, 2, 1…",
    "Esse cuidado vira lambida mais tarde. Pode esperar.",
  ],
  lixo: [
    "Menos um saco na cozinha, mais paz mental.",
    "Lixo fora. Cozinha respirando aliviada.",
    "Missão saco: concluída.",
  ],
  reciclavel: [
    "O planeta mandou um joinha discreto.",
    "Reciclável separado. Você é dessas pessoas.",
  ],
  lava_loucas: [
    "Lava-louças vazia, pia livre. O sonho de toda cozinha.",
    "Prato limpo no armário, paz na bancada.",
  ],
  louca: [
    "Pia vazia. Isso é felicidade sem exagero.",
    "Louça lavada. Até a esponja descansa.",
  ],
  geladeira: [
    "Geladeira em dia. Adeus, potinho misterioso.",
    "Nada vencido, nenhum susto. Muito bem.",
  ],
  lencol: [
    "Lençol limpo: o upgrade mais barato que existe.",
    "Hoje a cama vai ter cheirinho de hotel.",
  ],
  banheiro: [
    "Banheiro brilhando. Visitas podem vir.",
    "Missão sensível concluída com honra.",
  ],
  plantas: [
    "As plantinhas mandam fotossíntese em agradecimento.",
    "Regadas e felizes. Nenhuma folha julgando você.",
  ],
  default: [
    "Feito! A casa ficou um pouquinho melhor.",
    "Mais uma. Você está pegando o jeito.",
    "Pronto. Pode respirar, o ciclo recomeçou.",
    "Tarefa fora da cabeça, de volta ao sofá.",
  ],
};

export const MILESTONE_MESSAGES = {
  house_clear: "Tudo em ordem. Hoje o sofá é todo seu.",
  first_ever: "Primeiro check! O hábito começa aqui.",
} as const;

let lastIndexByKey: Record<string, number> = {};

// Primeiro check da vida neste aparelho: mostra MILESTONE_MESSAGES.first_ever uma única vez.
// Para rever na demo: apague a chave "casa:first-check" do localStorage e recarregue.
const FIRST_CHECK_KEY = "casa:first-check";
let firstCheckSeenInMemory = false;

function consumeFirstCheck(): boolean {
  if (typeof window === "undefined" || firstCheckSeenInMemory) return false;
  firstCheckSeenInMemory = true;
  try {
    if (localStorage.getItem(FIRST_CHECK_KEY)) return false;
    localStorage.setItem(FIRST_CHECK_KEY, "1");
    return true;
  } catch {
    return true; // sem localStorage: vale uma vez por carregamento da página
  }
}

/** Gratidão quando outro morador fez algo. `when`: "hoje" ou "ontem". */
export function gratitudeLine(name: string, taskTitle: string, when: string): string {
  return `${name} cuidou de “${taskTitle}” ${when}. A casa agradece.`;
}

/** Escolhe uma mensagem sem repetir a anterior da mesma chave */
export function pickMessage(microKey?: string | null): string {
  if (consumeFirstCheck()) return MILESTONE_MESSAGES.first_ever;
  const pool = MESSAGES[microKey ?? ""] ?? MESSAGES.default;
  if (pool.length === 1) return pool[0];
  const key = microKey ?? "default";
  let i = Math.floor(Math.random() * pool.length);
  if (i === lastIndexByKey[key]) i = (i + 1) % pool.length;
  lastIndexByKey[key] = i;
  return pool[i];
}
