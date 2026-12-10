"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Screen, ScreenHeader } from "@/components/ui/controls";
import { STREAK_DAYS, activeTasks, healthColor, houseHealth, useDemo } from "@/lib/demo-store";
import { DEMO_TZ } from "@/lib/mock";
import { getTaskStatus } from "@/lib/recurrence";
import { CARD, DISPLAY, FOCUS, MUTED, TONE } from "@/lib/ui";

// Seis dias anteriores (ok / não) + hoje. A sequência de 4 dias vem dos 4 últimos.
const FLAGS = [true, false, true, true, true, true];

function weekdayLabels(): string[] {
  const fmt = new Intl.DateTimeFormat("pt-BR", { weekday: "short", timeZone: DEMO_TZ });
  return FLAGS.map((_, i) => fmt.format(new Date(Date.now() - (6 - i) * 86_400_000)).replace(".", ""));
}

export default function SaudeDaCasaPage() {
  const { tasks } = useDemo();
  const active = activeTasks(tasks);
  const health = houseHealth(tasks);
  const late = active.filter((t) => getTaskStatus(t, DEMO_TZ).level === "late");
  const labels = weekdayLabels();

  const phrase = !active.length
    ? "Nada para acompanhar ainda."
    : health >= 80
      ? "A casa está em ótimo ritmo."
      : health >= 50
        ? "Dá pra melhorar sem estresse."
        : "Um tempinho hoje já muda esse número.";

  return (
    <Screen>
      <ScreenHeader title="Saúde da Casa" backHref="/hoje" />

      <div className="text-center">
        <svg viewBox="0 0 140 140" className="mx-auto h-44 w-44" role="img" aria-label={`Saúde da Casa ${health}%`}>
          <g transform="rotate(-90 70 70)">
            <circle cx="70" cy="70" r="58" fill="none" stroke="var(--track)" strokeWidth="12" />
            <motion.circle
              cx="70"
              cy="70"
              r="58"
              fill="none"
              stroke={healthColor(health)}
              strokeWidth="12"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: health / 100 }}
              transition={{ duration: 1, ease: "easeOut" }}
            />
          </g>
          <text x="70" y="80" textAnchor="middle" fontSize="30" fontWeight="700" fill="var(--ink)" className={DISPLAY}>
            {health}%
          </text>
        </svg>
        <p className="mt-2 text-[16px] font-medium">{phrase}</p>
      </div>

      <div className={`${CARD} mt-5 p-4`}>
        <p className="text-[14px] font-medium">Sequência da Casa em Ordem</p>
        <p className={`${DISPLAY} text-[26px] font-bold`}>
          {STREAK_DAYS} {STREAK_DAYS === 1 ? "dia" : "dias"}
        </p>
        <div className="mt-3 flex justify-between">
          {FLAGS.map((ok, i) => (
            <div key={i} className={`text-center text-[12px] ${MUTED}`}>
              <span
                className={`mx-auto mb-1 grid h-7 w-7 place-items-center rounded-full text-[13px] ${
                  ok ? "bg-[var(--brand)] text-white" : "bg-[var(--track)]"
                }`}
              >
                {ok ? "✓" : ""}
              </span>
              {labels[i]}
            </div>
          ))}
          <div className={`text-center text-[12px] ${MUTED}`}>
            <span
              className={`mx-auto mb-1 block h-7 w-7 rounded-full border-2 border-dashed ${
                health === 100 ? "border-[color:var(--brand)]" : "border-[color:var(--line)]"
              }`}
            />
            hoje
          </div>
        </div>
      </div>

      <h2 className={`${DISPLAY} mb-3 mt-6 text-[19px] font-semibold`}>O que pesa agora</h2>
      {late.length ? (
        <ul className="flex flex-col gap-2 p-0">
          {late.map((t) => (
            <li key={t.id} className="list-none">
              <Link href="/hoje" className={`${CARD} flex items-center gap-3 p-3 ${FOCUS}`}>
                <span className="text-xl" aria-hidden>
                  {t.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{t.title}</span>
                  <span className={`${TONE.late} mt-0.5 inline-block rounded-full px-2 py-0.5 text-[12.5px] font-medium`}>
                    {getTaskStatus(t, DEMO_TZ).label}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className={`${TONE.ok} rounded-2xl p-4 text-[14.5px] font-medium`}>
          Nada pesando agora. A casa está em ordem.
        </p>
      )}

      <div className={`${CARD} mt-6 p-4`}>
        <p className="text-[14px] font-medium">Como calculamos</p>
        <p className={`mt-1 text-[13.5px] ${MUTED}`}>
          É a fatia das tarefas ativas que não estão atrasadas. Tarefas pausadas não entram na conta.
        </p>
      </div>
    </Screen>
  );
}
