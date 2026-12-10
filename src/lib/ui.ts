// Classes compartilhadas pelas telas novas. Mesmos tokens do tokens.css.
export const CARD = "rounded-2xl border border-[color:var(--line)] bg-[var(--card)]";
export const TONE = {
  ok: "bg-[var(--ok-bg)] text-[color:var(--ok-fg)]",
  soon: "bg-[var(--soon-bg)] text-[color:var(--soon-fg)]",
  late: "bg-[var(--late-bg)] text-[color:var(--late-fg)]",
} as const;
export const BTN =
  "block w-full rounded-[14px] bg-[var(--brand)] px-4 py-3.5 text-center font-semibold text-white disabled:opacity-50";
export const BTN2 =
  "block w-full rounded-[14px] border border-[color:var(--line)] bg-[var(--card)] px-4 py-3.5 text-center font-semibold";
export const MUTED = "text-[color:var(--muted)]";
export const DISPLAY = "font-[family-name:var(--font-display)]";
export const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--brand)]";
