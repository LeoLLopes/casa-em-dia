"use client";

import Link from "next/link";
import { Screen } from "@/components/ui/controls";
import { gratitudeLine } from "@/lib/microcopy";
import {
  FREE_LIMITS,
  HOUSE_NAME,
  INVITE_CODE,
  STREAK_DAYS,
  activeTasks,
  houseHealth,
  useDemo,
} from "@/lib/demo-store";
import { BTN, CARD, DISPLAY, FOCUS, MUTED, TONE } from "@/lib/ui";

export default function CasaCompartilhadaPage() {
  const { tasks, members, logs, weekDone } = useDemo();
  const health = houseHealth(tasks);
  const other = logs.find((l) => l.by !== "Você" && (l.when === "hoje" || l.when === "ontem"));
  const thanks = other ? gratitudeLine(other.by, other.taskTitle, other.when) : null;
  const freeSlots = Math.max(0, FREE_LIMITS.members - members.length);
  const invite = `/convite/${INVITE_CODE}`;

  return (
    <Screen>
      <h1 className={`${DISPLAY} text-[34px] font-bold leading-[1.05] tracking-tight`}>Nossa casa</h1>
      <p className={`text-[14px] ${MUTED}`}>{HOUSE_NAME}</p>

      <Link href="/saude-da-casa" className={`${CARD} mt-5 block p-4 ${FOCUS}`}>
        <div className="flex items-baseline justify-between">
          <span className="font-medium">Esta semana</span>
          <span className={`${DISPLAY} text-[18px] font-bold`}>{health}% de saúde</span>
        </div>
        <p className="mt-1 text-[14px]">
          <b>{weekDone}</b> tarefas feitas pela casa
        </p>
        <p className={`text-[13px] ${MUTED}`}>{STREAK_DAYS} dias em ordem</p>
      </Link>

      <div className="mb-3 mt-7 flex items-baseline justify-between">
        <h2 className={`${DISPLAY} text-[19px] font-semibold`}>Moradores</h2>
        <span className={`text-[13px] ${MUTED}`}>
          {members.length} de {FREE_LIMITS.members}
        </span>
      </div>

      {members.length === 1 && (
        <p className={`${CARD} mb-2 p-4 text-[14.5px] ${MUTED}`}>
          Por enquanto só você mora aqui. Convide quem divide a casa.
        </p>
      )}

      <ul className="flex flex-col gap-2 p-0">
        {members.map((m) => {
          const last = logs.find((l) => l.by === m.display_name);
          return (
            <li key={m.user_id} className={`${CARD} flex list-none items-center gap-3 p-3`}>
              <span className={`grid h-10 w-10 place-items-center rounded-full text-xl ${TONE.ok}`} aria-hidden>
                {m.avatar_emoji}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{m.display_name}</p>
                <p className={`truncate text-[12.5px] ${MUTED}`}>
                  {last ? `Último: ${last.taskTitle} · ${last.when}` : "Ainda sem checks"}
                </p>
              </div>
            </li>
          );
        })}
        {Array.from({ length: freeSlots }).map((_, i) => (
          <li key={`slot-${i}`} className="list-none">
            <Link
              href={invite}
              className={`flex items-center gap-3 rounded-2xl border border-dashed border-[color:var(--line)] p-3 ${FOCUS}`}
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--track)] text-xl" aria-hidden>
                ◌
              </span>
              <span className={`flex-1 ${MUTED}`}>Vaga livre</span>
              <span className="text-[13px] font-semibold text-[color:var(--brand)]">+ Convidar</span>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className={`${DISPLAY} mb-3 mt-7 text-[19px] font-semibold`}>Atividade recente</h2>
      {thanks && <p className={`${TONE.ok} mb-3 rounded-xl px-3 py-2 text-[13.5px]`}>{thanks}</p>}
      {logs.length ? (
        <ul className={`${CARD} p-0`}>
          {logs.slice(0, 6).map((l, i) => (
            <li
              key={l.id}
              className={`flex list-none items-baseline justify-between gap-3 p-3 text-[14px] ${
                i ? "border-t border-[color:var(--line)]" : ""
              }`}
            >
              <span>
                <b>{l.by}</b> fez {l.taskTitle}
              </span>
              <span className={`shrink-0 text-[12.5px] ${MUTED}`}>{l.when}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={`${CARD} p-4 text-[14.5px] ${MUTED}`}>Quando alguém marcar uma tarefa, ela aparece aqui.</p>
      )}

      <Link href={invite} className={`${BTN} mt-6 ${FOCUS}`}>
        Convidar morador
      </Link>
      <Link href="/premium" className={`mt-3 block text-center text-[13px] underline ${MUTED}`}>
        Plano grátis: {activeTasks(tasks).length}/{FREE_LIMITS.tasks} tarefas · {members.length}/{FREE_LIMITS.members} moradores
      </Link>
    </Screen>
  );
}
