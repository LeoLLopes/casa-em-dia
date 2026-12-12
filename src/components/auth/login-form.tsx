"use client";

import { useState, type FormEvent } from "react";
import { Alert, Screen } from "@/components/ui/controls";
import { createClient } from "@/lib/supabase/client";
import { BTN, BTN2, CARD, DISPLAY, FOCUS, MUTED, TONE } from "@/lib/ui";

type Status = "idle" | "sending" | "sent";

function friendlyError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String((err as { message?: string })?.message ?? "");
  if (msg.includes("SUPABASE_ENV_MISSING")) {
    return "O Supabase ainda não está configurado: preencha o .env.local e reinicie o servidor.";
  }
  if (/rate limit|too many|429/i.test(msg)) return "Muitos pedidos de link. Espere um minuto e tente de novo.";
  return "Não consegui enviar o link. Confira o e-mail e tente de novo.";
}

export function LoginForm({ initialError, next }: { initialError: string | null; next: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(initialError);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(clean)) {
      setError("Confira o e-mail: parece que falta algo.");
      return;
    }
    setStatus("sending");
    setError(null);
    try {
      const supabase = createClient();
      // fuso do navegador: viaja no link (?tz=) e também no cadastro (user_metadata)
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const redirectTo = new URL("/auth/callback", window.location.origin);
      redirectTo.searchParams.set("next", next);
      if (tz) redirectTo.searchParams.set("tz", tz);
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: clean,
        options: { emailRedirectTo: redirectTo.toString(), data: tz ? { timezone: tz } : undefined },
      });
      if (otpError) throw otpError;
      setStatus("sent");
    } catch (err) {
      setStatus("idle");
      setError(friendlyError(err));
    }
  }

  return (
    <Screen>
      <div className="pt-10">
        <h1 className={`${DISPLAY} text-[34px] font-bold leading-[1.05] tracking-tight`}>Casa em Dia</h1>
        <p className={`mt-2 text-[15px] ${MUTED}`}>As tarefas invisíveis da casa, em dia e sem culpa.</p>

        {status === "sent" ? (
          <div className="mt-8">
            <div className={`${TONE.ok} rounded-2xl p-4`} role="status">
              <p className="font-semibold">Link enviado!</p>
              <p className="mt-1 text-[14px]">
                Abra o e-mail que mandamos para <b>{email.trim().toLowerCase()}</b> e toque no link. Se não
                chegar em 1 minuto, olhe o spam.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatus("idle");
                setError(null);
              }}
              className={`${BTN2} mt-4 ${FOCUS}`}
            >
              Usar outro e-mail
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 flex flex-col gap-3" noValidate>
            <label className="block">
              <span className={`text-[13px] ${MUTED}`}>Seu e-mail</span>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@email.com"
                aria-invalid={!!error}
                className={`${CARD} mt-1 h-14 w-full px-3 ${FOCUS}`}
              />
            </label>
            {error && <Alert>{error}</Alert>}
            <button type="submit" disabled={status === "sending"} className={`${BTN} ${FOCUS}`}>
              {status === "sending" ? "Enviando…" : "Entrar com link mágico"}
            </button>
            <p className={`text-center text-[13px] ${MUTED}`}>
              Sem senha: você recebe um link no e-mail e entra com um toque.
            </p>
          </form>
        )}
      </div>
    </Screen>
  );
}
