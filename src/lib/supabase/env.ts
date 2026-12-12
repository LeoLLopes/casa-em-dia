// Variáveis públicas do Supabase. Aceita a chave nova (publishable) ou a antiga (anon).
// Cada process.env.NEXT_PUBLIC_* aparece por extenso: é assim que o Next as embute no bundle.
export type SupabaseEnv = { url: string; key: string };

export function readSupabaseEnv(): SupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

export function requireSupabaseEnv(): SupabaseEnv {
  const env = readSupabaseEnv();
  if (!env) {
    throw new Error(
      "SUPABASE_ENV_MISSING: defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY em .env.local",
    );
  }
  return env;
}
