"use client";

import { Check } from "lucide-react";
import { PROFILE_BLOCKS, type ProfileFlag } from "@/lib/catalog";
import { BTN, CARD, DISPLAY, FOCUS, MUTED } from "@/lib/ui";

export function ProfileStep({
  selected,
  onToggle,
  onNext,
}: {
  selected: ProfileFlag[];
  onToggle: (flag: ProfileFlag) => void;
  onNext: () => void;
}) {
  return (
    <section className="pt-6">
      <p className={`text-sm ${MUTED}`}>Passo 1 de 2</p>
      <h1 className={`${DISPLAY} mt-1 text-[32px] font-bold leading-tight`}>Como é a sua casa?</h1>
      <p className={`mt-2 text-[15px] ${MUTED}`}>Toque no que combina. Montamos a lista com base nisso.</p>

      {PROFILE_BLOCKS.map((block) => (
        <div key={block.id} role="group" aria-labelledby={`block-${block.id}`} className="mt-6">
          <h2 id={`block-${block.id}`} className={`mb-2 text-[14px] font-semibold ${MUTED}`}>
            {block.title}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {block.cards.map((c) => {
              const on = selected.includes(c.flag);
              return (
                <button
                  key={c.flag}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onToggle(c.flag)}
                  className={`${CARD} relative min-h-[112px] p-3.5 text-left transition active:scale-[0.97] ${FOCUS} ${
                    on ? "!border-[color:var(--brand)] !bg-[var(--ok-bg)]" : ""
                  }`}
                >
                  {on && (
                    <Check
                      size={16}
                      aria-hidden
                      className="absolute right-3 top-3 text-[color:var(--brand)]"
                    />
                  )}
                  <span className="block text-2xl" aria-hidden>
                    {c.emoji}
                  </span>
                  <span className={`${DISPLAY} mt-1.5 block text-[15px] font-semibold leading-tight`}>{c.label}</span>
                  <span className={`mt-0.5 block text-[12.5px] leading-snug ${MUTED}`}>{c.hint}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <button type="button" onClick={onNext} className={`${BTN} mt-8 ${FOCUS}`}>
        Ver minha lista
      </button>
    </section>
  );
}
