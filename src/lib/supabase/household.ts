import type { SupabaseClient } from "@supabase/supabase-js";

export const DEFAULT_HOUSE_NAME = "Nossa casa";
export const FALLBACK_TIMEZONE = "America/Sao_Paulo";

/**
 * Garante que o usuário logado tenha uma casa. Se já é membro de alguma, devolve a mais antiga;
 * se não, passa por create_household (RPC) salvando o fuso do navegador.
 * O banco valida o fuso: valor inválido vira America/Sao_Paulo (ver migration).
 */
export async function ensureHousehold(
  supabase: SupabaseClient,
  userId: string,
  timeZone?: string | null,
): Promise<{ householdId: string; created: boolean }> {
  const { data: existing, error: selectError } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", userId)
    .order("joined_at", { ascending: true })
    .limit(1);
  if (selectError) throw new Error(selectError.message);
  if (existing && existing.length > 0) {
    return { householdId: existing[0].household_id as string, created: false };
  }

  const { data, error } = await supabase.rpc("create_household", {
    p_name: DEFAULT_HOUSE_NAME,
    p_timezone: timeZone || FALLBACK_TIMEZONE,
    p_tags: [],
  });
  if (error) throw new Error(error.message);
  return { householdId: data as string, created: true };
}
