/** Limite de tamanho dos nomes (pessoa e casa). Mesmo valor do CHECK da migration 0002. */
export const NAME_MAX = 60;

/** Tira espaços das pontas e colapsa espaços repetidos. */
export const cleanName = (raw: string) => raw.replace(/\s+/g, " ").trim();

/** Mensagem de erro para mostrar ao usuário, ou null se o nome é válido. */
export function validateName(raw: string, what: "pessoa" | "casa"): string | null {
  const v = cleanName(raw);
  if (!v) return what === "pessoa" ? "Escreva o seu nome." : "Escreva o nome da casa.";
  if (v.length > NAME_MAX) return `Use até ${NAME_MAX} caracteres.`;
  return null;
}
