"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Home, Users } from "lucide-react";
import { store, useDemo } from "@/lib/demo-store";
import { FOCUS } from "@/lib/ui";

const TABS = [
  { href: "/hoje", label: "Hoje", Icon: Home },
  { href: "/casa-compartilhada", label: "Casa", Icon: Users },
];

/** Abas Hoje | Casa (só nessas duas telas). z-20: acima do conteúdo (o botão de check usa transform e, sem isto, desenha por cima da barra); avisos usam z-30/z-40. */
export function TabBar() {
  const pathname = usePathname();
  if (!TABS.some((t) => t.href === pathname)) return null;
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-[color:var(--line)] bg-[var(--card)] pb-[env(safe-area-inset-bottom)]"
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
