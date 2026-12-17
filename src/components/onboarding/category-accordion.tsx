"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { Stepper, Switch } from "@/components/ui/controls";
import { categoryCounts, type CatalogCategory, type DraftItem } from "@/lib/catalog";
import { CARD, DISPLAY, FOCUS, MUTED } from "@/lib/ui";

/** Uma categoria como cartão compacto: ícone, nome, "2 ativas de 5" e seta; abre para as tarefas. */
export function CategoryAccordion({
  category,
  items,
  open,
  onToggleOpen,
  onToggleItem,
  onInterval,
}: {
  category: CatalogCategory;
  items: DraftItem[];
  open: boolean;
  onToggleOpen: () => void;
  onToggleItem: (key: string) => void;
  onInterval: (key: string, value: number) => void;
}) {
  const reduce = useReducedMotion();
  const { active, total } = categoryCounts(items, category.id);
  const panelId = `cat-${category.id}`;
  const mine = items.filter((i) => i.categoryId === category.id);

  return (
    <li className={`${CARD} list-none overflow-hidden`}>
      <h3 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggleOpen}
          className={`flex w-full items-center gap-3 p-3.5 text-left ${FOCUS}`}
        >
          <span className="text-2xl" aria-hidden>
            {category.emoji}
          </span>
          <span className="min-w-0 flex-1">
            <span className={`${DISPLAY} block font-semibold`}>{category.label}</span>{" "}
            <span className={`block text-[12.5px] ${MUTED}`}>
              {active} {active === 1 ? "ativa" : "ativas"} de {total}
            </span>
          </span>
          <ChevronDown
            size={20}
            aria-hidden
            className={`shrink-0 transition-transform duration-200 ${MUTED} ${open ? "rotate-180" : ""}`}
          />
        </button>
      </h3>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            key="panel"
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <ul className="flex flex-col gap-2 p-3 pt-0">
              {mine.map((it) =>
                it.existing ? (
                  <li
                    key={it.key}
                    className="flex list-none items-center gap-3 rounded-xl border border-[color:var(--line)] p-3 opacity-75"
                  >
                    <span className="text-2xl" aria-hidden>
                      {it.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{it.title}</p>
                      <p className={`text-[12.5px] ${MUTED}`}>
                        Já está na sua casa{it.existing.isActive ? "" : " (pausada)"}
                      </p>
                    </div>
                  </li>
                ) : (
                  <li
                    key={it.key}
                    className={`list-none rounded-xl border border-[color:var(--line)] p-3 transition-opacity ${
                      it.active ? "" : "opacity-70"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl" aria-hidden>
                        {it.emoji}
                      </span>
                      <p className="min-w-0 flex-1 truncate font-semibold">{it.title}</p>
                      <Switch checked={it.active} onChange={() => onToggleItem(it.key)} label={`Ativar ${it.title}`} />
                    </div>
                    <div className={`mt-2 flex items-center gap-2 pl-9 text-[13px] ${MUTED}`}>
                      A cada
                      <Stepper
                        value={it.interval}
                        onChange={(n) => onInterval(it.key, n)}
                        label={`frequência de ${it.title}`}
                      />
                    </div>
                  </li>
                ),
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}
