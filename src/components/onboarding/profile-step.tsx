"use client";

import { PROFILES, type ProfileKey } from "@/lib/templates";
import { BTN, CARD, DISPLAY, FOCUS, MUTED } from "@/lib/ui";

export function ProfileStep({
  selected,
  onToggle,
  onNext,
}: {
  selected: ProfileKey[];
  onToggle: (k: ProfileKey) => void;
  onNext: () => void;
}) {
  return (
    <section className="pt-6">
      <p className={`text-sm ${MUTED}`}>Passo 1 de 2</p>
      <h1 className={`${DISPLAY} mt-1 text-[32px] font-bold leading-tight`}>Como é a sua casa?</h1>
      <p className={`mt-2 text-[15px] ${MUTED}`}>Marque o que combina. Montamos a lista em segundos.</p>

      <div className="mt-6 grid grid-cols-2 gap-3">
        {PROFILES.map((p) => {
          const on = selected.includes(p.key);
          return (
            <button
              key={p.key}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(p.key)}
              className={`${CARD} p-4 text-left transition active:scale-[0.97] ${FOCUS} ${
                on ? "!border-[color:var(--brand)] !bg-[var(--ok-bg)]" : ""
              }`}
            >
              <span className="block text-3xl">{p.emoji}</span>
              <span className={`${DISPLAY} mt-2 block font-semibold`}>{p.label}</span>
              {on && <span className="mt-1 block text-[12.5px] font-medium text-[color:var(--ok-fg)]">✓ marcado</span>}
            </button>
          );
        })}
      </div>

      <button type="button" onClick={onNext} className={`${BTN} mt-8 ${FOCUS}`}>
        Ver minha lista
      </button>
    </section>
  );
}
