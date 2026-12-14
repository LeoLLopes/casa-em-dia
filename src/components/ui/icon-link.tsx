import Link from "next/link";
import type { ReactNode } from "react";
import { FOCUS } from "@/lib/ui";

/** Botão redondo de 40 px (ícone) que navega. Mesmo visual do botão de som. */
export function IconLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[color:var(--line)] bg-[var(--card)] text-[color:var(--muted)] ${FOCUS}`}
    >
      {children}
    </Link>
  );
}
