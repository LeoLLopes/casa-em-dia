"use client";

import { useState } from "react";
import Link from "next/link";
import { Alert } from "@/components/ui/controls";
import { CATALOG, newActive, type Draft } from "@/lib/catalog";
import { BTN, DISPLAY, FOCUS, MUTED, TONE } from "@/lib/ui";
import { CategoryAccordion } from "./category-accordion";

export function ReviewStep({
  draft,
  items,
  planLimit,
  existingActive,
  limitError,
  saving,
  saveError,
  onToggle,
  onInterval,
  onBack,
  onStart,
}: {
  draft: Draft;
  items: Draft["items"];
  /** teto de tarefas ativas do plano (plan_limits) */
  planLimit: number;
  /** tarefas que a casa já tem ativas (contam no teto) */
  existingActive: number;
  limitError: boolean;
  saving: boolean;
  saveError: string | null;
  onToggle: (key: string) => void;
  onInterval: (key: string, value: number) => void;
  onBack: () => void;
  onStart: () => void;
}) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(draft.open));
  const count = newActive(items).length;
  const toggleOpen = (id: string) =>
    setOpen((cur) => {
      const next = new Set(cur);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <section className="pt-4">
      <button type="button" onClick={onBack} className={`text-sm ${MUTED} ${FOCUS}`}>
        ← Voltar
      </button>
      <p className={`mt-3 text-sm ${MUTED}`}>Passo 2 de 2</p>
      <h1 className={`${DISPLAY} text-[30px] font-bold leading-tight`}>Sua lista sob medida</h1>

      <p className={`${TONE.ok} mt-3 rounded-2xl px-4 py-3 text-[14px] leading-snug`}>
        Pode avançar assim. Depois você ajusta ou ativa mais tarefas em <b>Perfil e casa</b>.
      </p>
      {draft.trimmed > 0 && (
        <p className={`mt-2 text-[13px] ${MUTED}`}>
          Deixamos {draft.trimmed} {draft.trimmed === 1 ? "sugestão desligada" : "sugestões desligadas"} para caber no
          limite do seu plano.
        </p>
      )}

      <ul className="mt-4 flex flex-col gap-2.5 p-0">
        {draft.order.map((id) => (
          <CategoryAccordion
            key={id}
            category={CATALOG.find((c) => c.id === id)!}
            items={items}
            open={open.has(id)}
            onToggleOpen={() => toggleOpen(id)}
            onToggleItem={onToggle}
            onInterval={onInterval}
          />
        ))}
      </ul>

      {/* espaço para o rodapé fixo não cobrir o fim da lista */}
      <div aria-hidden className="h-32" />

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[color:var(--line)] bg-[var(--card)] px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
        <div className="mx-auto max-w-md">
          {limitError && (
            <div className="mb-2">
              <Alert>
                Você atingiu o limite de {planLimit} tarefas ativas do seu plano.{" "}
                <Link href="/premium?why=tasks" className="font-semibold underline">
                  Conhecer o Plus
                </Link>
              </Alert>
            </div>
          )}
          {saveError && (
            <div className="mb-2">
              <Alert>{saveError}</Alert>
            </div>
          )}
          <button type="button" onClick={onStart} disabled={count === 0 || saving} className={`${BTN} ${FOCUS}`}>
            {saving ? "Salvando…" : count === 0 ? "Ative ao menos uma tarefa" : `Começar com ${count} ${count === 1 ? "tarefa" : "tarefas"}`}
          </button>
          <p className={`mt-1.5 text-center text-[12.5px] ${MUTED}`}>
            {existingActive + count} de {planLimit} vagas do plano em uso
          </p>
        </div>
      </div>
    </section>
  );
}
