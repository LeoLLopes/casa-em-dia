import type { SupabaseClient } from "@supabase/supabase-js";
import { DataError, raise } from "./errors";
import { NAME_MAX, cleanName } from "./validation";

const checked = (raw: string) => {
  const name = cleanName(raw);
  if (!name || name.length > NAME_MAX) throw new DataError("invalid_name", { code: "invalid" });
  return name;
};

/** Nome da própria pessoa (profiles.display_name). A RLS só deixa cada um editar o seu. */
export async function updateProfileName(supabase: SupabaseClient, userId: string, name: string) {
  const { data, error } = await supabase
    .from("profiles")
    .update({ display_name: checked(name) })
    .eq("id", userId)
    .select("id");
  if (error) raise(error);
  if (!data?.length) throw new DataError("not_found", { code: "not_found" });
}

/** Nome da casa (households.name). Só o dono passa pela RLS: para membro, 0 linhas. */
export async function updateHouseName(supabase: SupabaseClient, householdId: string, name: string) {
  const { data, error } = await supabase
    .from("households")
    .update({ name: checked(name) })
    .eq("id", householdId)
    .select("id");
  if (error) raise(error);
  if (!data?.length) throw new DataError("owner_only", { code: "forbidden" });
}
