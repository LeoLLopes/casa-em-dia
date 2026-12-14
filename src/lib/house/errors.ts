/** Erro de operação no banco, preservando o código do Postgres/PostgREST. */
export class DataError extends Error {
  code?: string;
  details?: string;
  constructor(message: string, opts: { code?: string; details?: string } = {}) {
    super(message);
    this.name = "DataError";
    this.code = opts.code;
    this.details = opts.details;
  }
}

/** Converte o `error` do supabase-js em DataError e lança. */
export function raise(error: { message: string; code?: string; details?: string }): never {
  throw new DataError(error.message, { code: error.code, details: error.details });
}

const text = (err: unknown) => {
  const e = err as { message?: string; code?: string; details?: string } | null;
  return `${e?.message ?? ""} ${e?.code ?? ""} ${e?.details ?? ""}`;
};

export const isPlanLimitError = (err: unknown) => /plan_limit_(tasks|members)/.test(text(err));
export const isSessionError = (err: unknown) =>
  /no_session|JWT|PGRST30[13]|not_authenticated|session/i.test(text(err));

/** Texto para o usuário. Nunca expõe SQL nem códigos internos. */
export function friendlyMessage(err: unknown): string {
  const t = text(err);
  if (/plan_limit_tasks/.test(t)) return "Você atingiu o limite de tarefas ativas do plano grátis.";
  if (/plan_limit_members/.test(t)) return "A casa atingiu o limite de moradores do plano grátis.";
  if (/undo_window_expired/.test(t)) return "Já passou o prazo para desfazer (10 minutos).";
  if (/done_at_in_future/.test(t)) return "O relógio do seu aparelho parece adiantado. Ajuste e tente de novo.";
  if (/SUPABASE_ENV_MISSING/.test(t)) return "O Supabase não está configurado. Confira o .env.local e reinicie o servidor.";
  if (isSessionError(err)) return "Sua sessão expirou. Entre de novo.";
  if (/permission denied|row-level security|column_locked|42501/i.test(t)) return "Você não tem permissão para essa ação.";
  if (/owner_only/.test(t)) return "Só quem criou a casa pode mudar o nome dela.";
  if (/invalid_name|profiles_display_name_len|households_name_len/.test(t)) return "O nome precisa ter de 1 a 60 caracteres.";
  if (/not_found/.test(t)) return "Não encontrei essa tarefa. Ela pode ter sido removida por outra pessoa.";
  if (/failed to fetch|networkerror|fetch failed|load failed/i.test(t)) {
    return "Sem conexão. Verifique a internet e tente de novo.";
  }
  return "Não consegui salvar. Tente de novo em instantes.";
}

/** Log para o console do navegador (ou do servidor). Nada de falha silenciosa. */
export function logError(context: string, err: unknown) {
  console.error(`[casa-em-dia] ${context}`, err);
}
