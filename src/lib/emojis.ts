/** 50 emojis básicos de rotina doméstica (5 categorias × 10). Inclui os emojis dos modelos do onboarding. */
export type EmojiItem = { e: string; name: string };
export type EmojiGroup = { id: string; label: string; items: EmojiItem[] };

export const DEFAULT_EMOJI = "🏠";

export const EMOJI_GROUPS: EmojiGroup[] = [
  {
    id: "limpeza",
    label: "Limpeza",
    items: [
      { e: "🧹", name: "vassoura" },
      { e: "🧽", name: "esponja" },
      { e: "🧼", name: "sabão" },
      { e: "🧴", name: "frasco de produto" },
      { e: "🪣", name: "balde" },
      { e: "🚿", name: "chuveiro" },
      { e: "🛁", name: "banheira" },
      { e: "🗑️", name: "lixeira" },
      { e: "♻️", name: "reciclagem" },
      { e: "🧻", name: "papel higiênico" },
    ],
  },
  {
    id: "cozinha",
    label: "Cozinha",
    items: [
      { e: "🍽️", name: "prato e talheres" },
      { e: "🍳", name: "frigideira" },
      { e: "🥘", name: "panela" },
      { e: "🔪", name: "faca" },
      { e: "🧊", name: "gelo" },
      { e: "🥗", name: "salada" },
      { e: "☕", name: "café" },
      { e: "🍞", name: "pão" },
      { e: "🥤", name: "copo" },
      { e: "🍎", name: "maçã" },
    ],
  },
  {
    id: "pets",
    label: "Pets",
    items: [
      { e: "🐈", name: "gato" },
      { e: "🐕", name: "cachorro" },
      { e: "🐾", name: "patinhas" },
      { e: "🦴", name: "osso" },
      { e: "🥣", name: "tigela" },
      { e: "💧", name: "gota d'água" },
      { e: "🐟", name: "peixe" },
      { e: "🐦", name: "pássaro" },
      { e: "🐹", name: "hamster" },
      { e: "🐢", name: "tartaruga" },
    ],
  },
  {
    id: "quarto",
    label: "Quarto e roupas",
    items: [
      { e: "🛏️", name: "cama" },
      { e: "🧺", name: "cesto de roupa" },
      { e: "👕", name: "camiseta" },
      { e: "👖", name: "calça" },
      { e: "🧦", name: "meias" },
      { e: "🧥", name: "casaco" },
      { e: "🛋️", name: "sofá" },
      { e: "🚪", name: "porta" },
      { e: "🧸", name: "ursinho" },
      { e: "👗", name: "vestido" },
    ],
  },
  {
    id: "casa",
    label: "Casa e plantas",
    items: [
      { e: "🏠", name: "casa" },
      { e: "🪴", name: "vaso de planta" },
      { e: "🌱", name: "muda" },
      { e: "🌿", name: "folhas" },
      { e: "🌻", name: "girassol" },
      { e: "🌳", name: "árvore" },
      { e: "🔑", name: "chave" },
      { e: "🔧", name: "ferramenta" },
      { e: "💡", name: "lâmpada" },
      { e: "📦", name: "caixa" },
    ],
  },
];

export const emojiName = (e: string) => EMOJI_GROUPS.flatMap((g) => g.items).find((i) => i.e === e)?.name;
