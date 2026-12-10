"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Alert, Screen, ScreenHeader } from "@/components/ui/controls";
import { FREE_LIMITS, HOUSE_NAME, INVITE_CODE, store, useDemo } from "@/lib/demo-store";
import { BTN, BTN2, CARD, DISPLAY, FOCUS, MUTED, TONE } from "@/lib/ui";

type Tab = "link" | "guest";

export default function ConvitePage({ params }: { params: { code: string } }) {
  const router = useRouter();
  const { members } = useDemo();
  const codeOk = params.code === INVITE_CODE;
  const [tab, setTab] = useState<Tab>(codeOk ? "link" : "guest");
  const [forceInvalid, setForceInvalid] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  const full = members.length >= FREE_LIMITS.members;
  const invalid = !codeOk || forceInvalid;
  const url = `casaemdia.app/convite/${INVITE_CODE}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(`https://${url}`);
      store.showToast("Link copiado");
    } catch {
      store.showToast("Não consegui copiar. Selecione o link e copie à mão.");
    }
  }

  function share() {
    navigator
      .share({ title: "Casa em Dia", text: "Entra na nossa casa no Casa em Dia", url: `https://${url}` })
      .catch(() => {});
  }

  function join() {
    if (full) return;
    store.addMember({ user_id: "u-leo", display_name: "Leo", avatar_emoji: "🌻" });
    store.showToast("Leo entrou na casa (simulação)");
    router.push("/casa-compartilhada");
  }

  return (
    <Screen>
      <ScreenHeader title="Convidar moradores" backHref="/casa-compartilhada" />

      <div role="tablist" className={`${CARD} flex p-1`}>
        {(
          [
            ["link", "Convidar"],
            ["guest", "Como o convidado vê"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`flex-1 rounded-xl py-2 text-[14px] font-semibold transition-colors ${FOCUS} ${
              tab === k ? "bg-[var(--brand)] text-white" : ""
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
        {tab === "link" ? (
          <>
            <div className={`${CARD} mt-4 p-4`}>
              <p className={`text-[13px] ${MUTED}`}>Link da sua casa</p>
              <p className="mt-1 select-all break-all font-mono text-[14px] font-semibold">{url}</p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={copy} className={`${BTN} ${FOCUS}`}>
                  Copiar link
                </button>
                {canShare && (
                  <button type="button" onClick={share} className={`${BTN2} ${FOCUS}`}>
                    Compartilhar
                  </button>
                )}
              </div>
            </div>

            <p className="mt-5 text-[13.5px] font-medium">
              {members.length} de {FREE_LIMITS.members} moradores no plano grátis
            </p>
            <div className="mt-3 flex justify-around">
              {Array.from({ length: FREE_LIMITS.members }).map((_, i) => {
                const m = members[i];
                return (
                  <motion.span
                    key={m?.user_id ?? `free-${i}`}
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    className={`text-center text-[13px] ${m ? "" : MUTED}`}
                  >
                    <span
                      className={`mx-auto mb-1 grid h-11 w-11 place-items-center rounded-full text-xl ${
                        m ? TONE.ok : "bg-[var(--track)]"
                      }`}
                    >
                      {m ? m.avatar_emoji : "◌"}
                    </span>
                    {m ? m.display_name : "vaga livre"}
                  </motion.span>
                );
              })}
            </div>
            <p className={`mt-4 text-[13px] ${MUTED}`}>
              Quem abrir o link entra na casa depois de entrar com e-mail ou Google.
            </p>
            {full && (
              <div className="mt-4">
                <Alert>
                  A casa está cheia no plano grátis.{" "}
                  <Link href="/premium?why=members" className="font-semibold underline">
                    Conhecer o Plus
                  </Link>
                </Alert>
              </div>
            )}
          </>
        ) : (
          <>
            <div className={`${CARD} mt-4 p-6 text-center`}>
              <div className="text-5xl" aria-hidden>
                🏠
              </div>
              {invalid ? (
                <>
                  <p className={`${DISPLAY} mt-3 text-[20px] font-bold`}>Convite não encontrado</p>
                  <div className="mt-3 text-left">
                    <Alert>Este convite não existe mais. Peça um novo link a quem convidou.</Alert>
                  </div>
                </>
              ) : (
                <>
                  <p className={`${DISPLAY} mt-3 text-[22px] font-bold`}>Marina convidou você</p>
                  <p className={`mt-1 text-[14px] ${MUTED}`}>
                    {HOUSE_NAME} · {members.length} {members.length === 1 ? "morador" : "moradores"}
                  </p>
                  {full && (
                    <div className="mt-4 text-left">
                      <Alert>Esta casa já tem {FREE_LIMITS.members} moradores, o limite do plano grátis.</Alert>
                    </div>
                  )}
                  <button type="button" onClick={join} disabled={full} className={`${BTN} mt-5 ${FOCUS}`}>
                    Entrar na casa
                  </button>
                </>
              )}
            </div>
            {codeOk && (
              <button
                type="button"
                onClick={() => setForceInvalid((v) => !v)}
                className={`mt-3 w-full text-center text-[13px] underline ${MUTED} ${FOCUS}`}
              >
                {forceInvalid ? "Ver link válido" : "Ver link inválido"}
              </button>
            )}
          </>
        )}
      </motion.div>
    </Screen>
  );
}
