"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { EMOJI_GROUPS, emojiName } from "@/lib/emojis";
import { DISPLAY, FOCUS, MUTED } from "@/lib/ui";

/**
 * Botão quadrado de 56 px com o emoji atual; ao tocar abre uma grade de 50 emojis curados
 * (sem digitação livre). Escape, botão Fechar e toque fora fecham; o foco volta ao botão.
 */
export function EmojiPicker({
  value,
  onChange,
  labelledBy,
}: {
  value: string;
  onChange: (emoji: string) => void;
  labelledBy?: string;
}) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  // ao abrir: trava a rolagem do fundo e leva o foco para o emoji atual (ou o primeiro)
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const target =
      panelRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ??
      panelRef.current?.querySelector<HTMLElement>("button[data-emoji]");
    target?.focus({ preventScroll: true }); // o foco não pode rolar o modal: ele abre sempre no topo
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
      return;
    }
    if (e.key !== "Tab") return;
    // mantém o Tab dentro do modal
    const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>("button") ?? []);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const name = emojiName(value);
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : "Ícone da tarefa"}
        aria-description={`Selecionado: ${name ?? value}. Toque para alterar.`}
        className={`grid h-14 w-14 place-items-center rounded-2xl border border-[color:var(--line)] bg-[var(--card)] text-[28px] leading-none ${FOCUS}`}
      >
        <span aria-hidden>{value}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="overlay"
            className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
            style={{ background: "rgba(10, 20, 24, 0.5)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              onKeyDown={onKeyDown}
              initial={reduce ? false : { y: 32, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { y: 32, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[color:var(--line)] bg-[var(--card)] px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:rounded-3xl"
            >
              {/* cabeçalho fixo: título e Fechar continuam visíveis enquanto a grade rola */}
              <div className="sticky top-0 z-10 -mx-4 -mt-4 flex items-center justify-between bg-[var(--card)] px-4 pb-1 pt-4">
                <h2 id={titleId} className={`${DISPLAY} text-[19px] font-semibold`}>
                  Escolher ícone
                </h2>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Fechar"
                  className={`grid h-10 w-10 place-items-center rounded-full border border-[color:var(--line)] ${FOCUS}`}
                >
                  <X size={18} />
                </button>
              </div>

              {EMOJI_GROUPS.map((g) => (
                <section key={g.id} aria-label={g.label}>
                  <h3 className={`mb-2 mt-4 text-[13px] font-semibold ${MUTED}`}>{g.label}</h3>
                  <div className="grid grid-cols-5 gap-2">
                    {g.items.map((it) => {
                      const selected = it.e === value;
                      return (
                        <button
                          key={it.e}
                          type="button"
                          data-emoji
                          aria-pressed={selected}
                          aria-label={it.name}
                          title={it.name}
                          onClick={() => {
                            onChange(it.e);
                            close();
                          }}
                          className={`grid h-12 place-items-center rounded-xl border text-[26px] leading-none ${FOCUS} ${
                            selected
                              ? "border-[color:var(--brand)] bg-[var(--ok-bg)]"
                              : "border-[color:var(--line)] bg-[var(--card)]"
                          }`}
                        >
                          <span aria-hidden>{it.e}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
