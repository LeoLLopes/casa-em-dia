import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { readSupabaseEnv } from "./env";

// Rotas abertas a quem não está logado. Todo o resto exige sessão.
// /convite fica aberto de propósito: quem recebe o link precisa vê-lo antes de entrar.
const PUBLIC_PREFIXES = ["/login", "/auth", "/convite"];

const isPublic = (pathname: string) =>
  PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

/** Renova a sessão (cookies) a cada requisição e protege as rotas privadas. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  // Sem Supabase configurado (.env.local ausente) o protótipo continua abrindo normalmente.
  const env = readSupabaseEnv();
  if (!env) return response;

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  let userId: string | null = null;
  try {
    // getUser() valida o token no servidor do Supabase (getSession() só lê o cookie).
    const { data } = await supabase.auth.getUser();
    userId = data.user?.id ?? null;
  } catch {
    userId = null;
  }

  const { pathname, search } = request.nextUrl;
  const redirect = (path: string, params?: Record<string, string>) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    Object.entries(params ?? {}).forEach(([k, v]) => url.searchParams.set(k, v));
    const res = NextResponse.redirect(url);
    // leva junto os cookies renovados, senão o usuário "desloga" no próximo request
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  if (!userId && !isPublic(pathname)) return redirect("/login", { next: pathname + search });
  if (userId && pathname === "/login" && !request.nextUrl.searchParams.has("error")) {
    return redirect("/hoje");
  }
  return response;
}
