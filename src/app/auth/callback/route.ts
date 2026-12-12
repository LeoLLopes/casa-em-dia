import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { ensureHousehold } from "@/lib/supabase/household";

const OTP_TYPES: EmailOtpType[] = ["email", "magiclink", "signup"];

/** Só aceita caminho interno (evita open redirect) e nunca volta para /login ou /auth. */
function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "/hoje";
  if (raw.startsWith("/login") || raw.startsWith("/auth")) return "/hoje";
  return raw;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  // atrás de proxy (Vercel) o host real vem em x-forwarded-host
  const forwardedHost = request.headers.get("x-forwarded-host");
  const base = process.env.NODE_ENV !== "development" && forwardedHost ? `https://${forwardedHost}` : origin;
  const go = (path: string) => NextResponse.redirect(`${base}${path}`);

  const next = safeNext(searchParams.get("next"));
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  let supabase: ReturnType<typeof createClient>;
  try {
    supabase = createClient();
  } catch {
    return go("/login?error=config");
  }

  // Fluxo padrão (PKCE): ?code=…   |   Fluxo por token (funciona em outro aparelho): ?token_hash=…&type=…
  let authError: unknown = null;
  if (code) {
    ({ error: authError } = await supabase.auth.exchangeCodeForSession(code));
  } else if (tokenHash && type && OTP_TYPES.includes(type)) {
    ({ error: authError } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash }));
  } else {
    authError = new Error("missing_code");
  }
  if (authError) return go("/login?error=link_invalido");

  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return go("/login?error=link_invalido");

  // Quem chega por um convite vai ENTRAR numa casa: não cria uma casa vazia para ela.
  if (!next.startsWith("/convite/")) {
    const metaTz = typeof user.user_metadata?.timezone === "string" ? user.user_metadata.timezone : null;
    try {
      const { created } = await ensureHousehold(supabase, user.id, searchParams.get("tz") ?? metaTz);
      // 1º acesso (casa recém-criada, sem tarefas): vai direto escolher o modelo
      if (created && next === "/hoje") return go("/onboarding");
    } catch {
      return go("/login?error=casa");
    }
  }
  return go(next);
}
