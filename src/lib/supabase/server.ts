import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { requireSupabaseEnv } from "./env";

/**
 * Cliente para Server Components, Route Handlers e Server Actions.
 * Next 14: cookies() é síncrono. Ao subir para o Next 15+, troque por `await cookies()`.
 */
export function createClient() {
  const { url, key } = requireSupabaseEnv();
  const cookieStore = cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Chamado de um Server Component (não pode gravar cookie): o middleware renova a sessão.
        }
      },
    },
  });
}
