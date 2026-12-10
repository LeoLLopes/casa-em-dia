"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Home, Users } from "lucide-react";
import { INVITE_CODE, store, useDemo } from "@/lib/demo-store";
import { FOCUS } from "@/lib/ui";

type Item = { href: string; label: string; match?: string };

/** Barra superior da demonstração: atalhos para todas as telas */
export function DemoBar() {
  const pathname = usePathname();
  const { tasks } = useDemo();
  const firstId = tasks[0]?.id;
  const items: Item[] = [
    { href: "/onboarding", label: "Onboarding" },
    { href: "/hoje", label: "Hoje na Casa" },
    { href: "/casa-compartilhada", label: "Casa Compartilhada" },
    { href: "/saude-da-casa", label: "Saúde da Casa" },
    {
      href: firstId ? `/configuracao-tarefa?id=${firstId}` : "/configuracao-tarefa",
      match: "/configuracao-tarefa",
      label: "Configuração",
    },
    { href: `/convite/${INVITE_CODE}`, match: "/convite", label: "Convite" },
    { href: "/premium", label: "Premium" },
  ];
  const chip = "whitespace-nowrap rounded-full border px-3 py-1.5 text-[13px] font-medium";
  return (
    <div className="sticky top-0 z-30 border-b border-[color:var(--line)] bg-[var(--paper)]">
      <nav aria-label="Telas da demonstração" className="mx-auto flex max-w-md gap-2 overflow-x-auto px-3 py-2.5">
        {items.map((it) => {
          const on = pathname.startsWith(it.match ?? it.href);
          return (
            <Link
              key={it.label}
              href={it.href}
              aria-current={on ? "page" : undefined}
              className={`${chip} ${FOCUS} ${
                on
                  ? "border-[color:var(--brand)] bg-[var(--brand)] text-white"
                  : "border-[color:var(--line)] bg-[var(--card)]"
              }`}
            >
              {it.label}
            </Link>
          );
        })}
        <button type="button" onClick={store.reset} className={`${chip} ${FOCUS} border-[color:var(--line)] bg-[var(--card)]`}>
          ↺ Reiniciar
        </button>
      </nav>
    </div>
  );
}

const TABS = [
  { href: "/hoje", label: "Hoje", Icon: Home },
  { href: "/casa-compartilhada", label: "Casa", Icon: Users },
];

/** Abas Hoje | Casa (só aparecem nessas duas telas). Sem z-index: o aviso do Hoje fica por cima. */
export function TabBar() {
  const pathname = usePathname();
  if (!TABS.some((t) => t.href === pathname)) return null;
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 border-t border-[color:var(--line)] bg-[var(--card)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex max-w-md">
        {TABS.map(({ href, label, Icon }) => {
          const on = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={on ? "page" : undefined}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[13px] font-semibold ${FOCUS}`}
              style={{ color: on ? "var(--brand)" : "var(--muted)" }}
            >
              <Icon size={20} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** Aviso inferior compartilhado pelas telas novas */
export function ToastHost() {
  const { toast } = useDemo();
  useEffect(() => {
    if (!toast) return;
    const id = toast.id;
    const t = setTimeout(() => store.clearToast(id), 3200);
    return () => clearTimeout(t);
  }, [toast]);
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          role="status"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          className="fixed inset-x-4 bottom-24 z-40 mx-auto max-w-md rounded-2xl px-4 py-3 text-[14.5px] font-medium shadow-lg"
          style={{ background: "var(--ink)", color: "var(--paper)" }}
        >
          {toast.text}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
