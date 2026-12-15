"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { DISPLAY, FOCUS, TONE } from "@/lib/ui";

/** Container de tela: mesma largura do Hoje, com entrada suave (fade + 8 px, 250 ms) */
export function Screen({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.main
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mx-auto min-h-dvh w-full max-w-md px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6"
    >
      {children}
    </motion.main>
  );
}

export function ScreenHeader({
  title,
  backHref,
  onBack,
}: {
  title: string;
  backHref?: string;
  onBack?: () => void;
}) {
  const cls = `grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[color:var(--line)] bg-[var(--card)] ${FOCUS}`;
  return (
    <div className="mb-5 flex items-center gap-3">
      {onBack ? (
        <button type="button" onClick={onBack} aria-label="Voltar" className={cls}>
          <ArrowLeft size={18} />
        </button>
      ) : (
        <Link href={backHref ?? "/hoje"} aria-label="Voltar" className={cls}>
          <ArrowLeft size={18} />
        </Link>
      )}
      <h1 className={`${DISPLAY} text-[22px] font-bold`}>{title}</h1>
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${FOCUS}`}
      style={{ background: checked ? "var(--brand)" : "var(--track)" }}
    >
      <span
        className="absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all duration-200"
        style={{ left: checked ? 22 : 2 }}
      />
    </button>
  );
}

export function Stepper({
  value,
  onChange,
  label,
  min = 1,
  max = 365,
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  min?: number;
  max?: number;
}) {
  const btn = `grid h-10 w-10 place-items-center rounded-xl border border-[color:var(--line)] bg-[var(--card)] text-lg disabled:opacity-40 ${FOCUS}`;
  return (
    <div className="flex items-center gap-1">
      <button type="button" className={btn} disabled={value <= min} aria-label={`Diminuir ${label}`} onClick={() => onChange(Math.max(min, value - 1))}>
        −
      </button>
      <span className="min-w-[4.5rem] text-center font-semibold tabular-nums">
        {value} {value === 1 ? "dia" : "dias"}
      </span>
      <button type="button" className={btn} disabled={value >= max} aria-label={`Aumentar ${label}`} onClick={() => onChange(Math.min(max, value + 1))}>
        +
      </button>
    </div>
  );
}

export function Alert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className={`${TONE.late} rounded-xl px-3 py-2 text-[13.5px]`}>
      {children}
    </p>
  );
}
