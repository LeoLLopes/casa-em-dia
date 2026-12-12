"use client";

import Link from "next/link";
import { Alert, Stepper, Switch } from "@/components/ui/controls";
import type { DraftItem } from "@/lib/templates";
import { BTN, CARD, DISPLAY, FOCUS, MUTED } from "@/lib/ui";

export function ReviewStep({
  items,
  limitError,
  limit,
  existingActive,
  saving,
  saveError,
  onToggle,
  onInterval,
  onBack,
  onStart,
}: {
  items: DraftItem[];
  limitError: boolean;
  limit: number;
  existingActive: number;
  saving: boolean;
  saveError: string | null;
  onToggle: (index: number) => void;
  onInterval: (index: number, value: number) => void;
  onBack: () => void;
  onStart: () => void;
}) {
  const activeCount = items.filter((i) => i.active).length;
  return (
    <section className="pt-4">
      <button type="button" onClick={onBack} className={`text-sm ${MUTED} ${FOCUS}`}>
        ← Voltar
      </button>
      <p className={`mt-3 text-sm ${MUTED}`}>Passo 2 de 2</p>
      <h1 className={`${DISPLAY} text-[30px] font-bold leading-tight`}>Sua lista está pronta</h1>
      <p className={`mt-2 text-[15px] ${MUTED}`}>Ative o que fizer sentido e ajuste a frequência.</p>

      <p className="mt-4 text-[13.5px] font-medium">
        {activeCount} de {limit} tarefas ativas no seu plano
        {existingActive > 0 ? ` (além das ${existingActive} que você já tem)` : ""}
      </p>
      {limitError && (
        <div className="mt-2">
          <Alert>
            Você atingiu o limite de tarefas ativas do seu plano.{" "}
            <Link href="/premium?why=tasks" className="font-semibold underline">
              Conhecer o Plus
            </Link>
          </Alert>
        </div>
      )}

      <ul className="mt-3 flex flex-col gap-2 p-0">
        {items.map((it, i) => (
          <li key={it.id} className={`${CARD} list-none p-3 transition-opacity ${it.active ? "" : "opacity-60"}`}>
            <div className="flex items-center gap-3">
              <span className="text-2xl" aria-hidden>
                {it.emoji}
              </span>
              <p className="min-w-0 flex-1 truncate font-semibold">{it.title}</p>
              <Switch checked={it.active} onChange={() => onToggle(i)} label={`Ativar ${it.title}`} />
            </div>
            <div className={`mt-2 flex items-center gap-2 pl-9 text-[13px] ${MUTED}`}>
              A cada
              <Stepper value={it.interval} onChange={(n) => onInterval(i, n)} label={`frequência de ${it.title}`} />
            </div>
          </li>
        ))}
      </ul>

      {saveError && (
        <div className="mt-4">
          <Alert>{saveError}</Alert>
        </div>
      )}
      <button type="button" onClick={onStart} disabled={activeCount === 0 || saving} className={`${BTN} mt-6 ${FOCUS}`}>
        {saving ? "Salvando…" : "Começar"}
      </button>
      {activeCount === 0 && <p className={`mt-2 text-center text-[13px] ${MUTED}`}>Ative ao menos uma tarefa.</p>}
    </section>
  );
}
