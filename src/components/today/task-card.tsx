"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { pickMessage } from "@/lib/microcopy";
import {
  getTaskStatus,
  relativeDay,
  type Level,
  type Member,
  type Task,
} from "@/lib/recurrence";

const LEVEL_STYLE: Record<Level, { bg: string; fg: string; ring: string }> = {
  ok: { bg: "var(--ok-bg)", fg: "var(--ok-fg)", ring: "var(--ok-ring)" },
  soon: { bg: "var(--soon-bg)", fg: "var(--soon-fg)", ring: "var(--soon-ring)" },
  due: { bg: "var(--soon-bg)", fg: "var(--soon-fg)", ring: "var(--soon-ring)" },
  late: { bg: "var(--late-bg)", fg: "var(--late-fg)", ring: "var(--late-ring)" },
};

const CELEBRATION_MS = 1500;

type Props = {
  task: Task;
  timeZone: string;
  members: Member[];
  currentUserId: string;
  /** Chamado no instante do toque. Atualização otimista e persistência ficam no pai. */
  onComplete: (task: Task, origin: { x: number; y: number }) => void;
  /** Há um check seu, recente, que o banco ainda aceita desfazer (janela de 10 min). */
  canUndo?: boolean;
  undoing?: boolean;
  onUndo?: () => void;
};

export function TaskCard({ task, timeZone, members, currentUserId, onComplete, canUndo, undoing, onUndo }: Props) {
  const reduceMotion = useReducedMotion();
  const [celebrating, setCelebrating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const status = getTaskStatus(task, timeZone);
  const style = LEVEL_STYLE[status.level];

  const who = task.last_done_by
    ? task.last_done_by === currentUserId
      ? "Você"
      : (members.find((m) => m.user_id === task.last_done_by)?.display_name ?? "Alguém")
    : null;
  const lastDone =
    who && task.last_done_at ? `${who} fez ${relativeDay(task.last_done_at, timeZone)}` : "Ainda não feita";

  function handlePress() {
    if (celebrating) return; // evita duplo toque durante a celebração
    const rect = buttonRef.current?.getBoundingClientRect();
    const origin = rect
      ? {
          x: (rect.left + rect.width / 2) / window.innerWidth,
          y: (rect.top + rect.height / 2) / window.innerHeight,
        }
      : { x: 0.5, y: 0.7 };

    setCelebrating(true);
    setMessage(pickMessage(task.micro_key));
    onComplete(task, origin);

    // anel "esvazia" após a celebração; a mensagem some um pouco depois
    timers.current.push(
      setTimeout(() => setCelebrating(false), CELEBRATION_MS),
      setTimeout(() => setMessage(null), CELEBRATION_MS + 1400),
    );
  }

  return (
    <motion.li
      layout={reduceMotion ? false : "position"}
      transition={{ type: "spring", stiffness: 420, damping: 38 }}
      className="list-none rounded-2xl border bg-[var(--card)] p-3.5"
      style={{ borderColor: "var(--line)" }}
    >
      <div className="flex items-center gap-3">
        <Link
          href={`/configuracao-tarefa?id=${task.id}`}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-xl outline-none focus-visible:ring-2"
        >
        <div
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-2xl"
          style={{ background: style.bg }}
          aria-hidden
        >
          {task.emoji}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate font-[family-name:var(--font-display)] text-[17px] font-semibold leading-tight">
            {task.title}
          </p>
          <p
            className="mt-1 inline-flex max-w-full rounded-full px-2 py-0.5 text-[12.5px] font-medium"
            style={{ background: style.bg, color: style.fg }}
          >
            <span className="truncate">{celebrating ? "Feito agora" : status.label}</span>
          </p>
        </div>
        </Link>

        <CheckButton
          ref={buttonRef}
          title={task.title}
          ringColor={style.ring}
          progress={status.progress}
          celebrating={celebrating}
          reduceMotion={!!reduceMotion}
          onPress={handlePress}
        />
      </div>

      {/* Fora do <Link>: o "desfazer" é um botão e não pode ficar dentro de um link. pl-14 = alinha com o texto. */}
      <p className="mt-1 truncate pl-14 text-[12.5px]" style={{ color: "var(--muted)" }}>
        {lastDone}
        {canUndo && onUndo && (
          <>
            {" · "}
            <button
              type="button"
              onClick={onUndo}
              disabled={undoing}
              className="font-medium underline outline-none focus-visible:ring-2 disabled:opacity-60"
              style={{ color: "var(--brand)" }}
            >
              {undoing ? "desfazendo…" : "desfazer"}
            </button>
          </>
        )}
      </p>

      <AnimatePresence initial={false}>
        {message && (
          <motion.p
            key="msg"
            role="status"
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: "auto", marginTop: 10 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden rounded-xl px-3 py-2 text-[13.5px] leading-snug"
            style={{ background: "var(--ok-bg)", color: "var(--ok-fg)" }}
          >
            {message}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

/* ------------------------------------------------------------------ */
/* Botão de check: anel de ciclo + preenchimento + risco do check + burst */
/* ------------------------------------------------------------------ */

type CheckProps = {
  title: string;
  ringColor: string;
  progress: number;
  celebrating: boolean;
  reduceMotion: boolean;
  onPress: () => void;
};

const BURST = Array.from({ length: 8 }, (_, i) => (i * 360) / 8);

const CheckButton = forwardRef<HTMLButtonElement, CheckProps>(function CheckButton(
  { title, ringColor, progress, celebrating, reduceMotion, onPress },
  ref,
) {
  const R = 24;
  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={onPress}
      whileTap={reduceMotion ? undefined : { scale: 0.86 }}
      animate={celebrating && !reduceMotion ? { scale: [1, 1.14, 1] } : { scale: 1 }}
      transition={{ duration: 0.4 }}
      aria-label={`Marcar "${title}" como feita`}
      className="relative h-14 w-14 shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      style={{ ["--tw-ring-color" as string]: "var(--brand)" }}
    >
      {/* trilho + progresso do ciclo */}
      <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="28" cy="28" r={R} fill="none" stroke="var(--track)" strokeWidth="4" />
        <motion.circle
          cx="28"
          cy="28"
          r={R}
          fill="none"
          stroke={celebrating ? "var(--brand)" : ringColor}
          strokeWidth="4"
          strokeLinecap="round"
          initial={false}
          animate={{ pathLength: celebrating ? 1 : Math.max(progress, 0.03) }}
          transition={{ duration: celebrating ? 0.35 : 0.9, ease: "easeOut" }}
        />
      </svg>

      {/* preenchimento ao concluir */}
      <motion.span
        aria-hidden
        className="absolute inset-[7px] rounded-full"
        initial={false}
        animate={{
          backgroundColor: celebrating ? "var(--brand)" : "rgba(0,0,0,0)",
          scale: celebrating ? 1 : 0.8,
        }}
        transition={{ type: "spring", stiffness: 500, damping: 26 }}
      />

      {/* check desenhado */}
      <svg viewBox="0 0 24 24" className="absolute inset-0 m-auto h-6 w-6" aria-hidden fill="none">
        <motion.path
          d="M5.5 12.8l4.2 4.2 8.8-9.6"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{
            stroke: celebrating ? "#ffffff" : "var(--muted)",
            pathLength: celebrating ? 1 : 0.0001,
            opacity: celebrating ? 1 : 0.55,
          }}
          transition={{ duration: 0.3, delay: celebrating ? 0.12 : 0 }}
        />
        {/* check "fantasma" sempre visível para indicar a ação */}
        {!celebrating && (
          <path
            d="M5.5 12.8l4.2 4.2 8.8-9.6"
            stroke="var(--muted)"
            strokeOpacity="0.55"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>

      {/* burst de partículas */}
      <AnimatePresence>
        {celebrating && !reduceMotion &&
          BURST.map((deg) => (
            <motion.span
              key={deg}
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full"
              style={{ background: "var(--brand)", marginLeft: -3, marginTop: -3 }}
              initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
              animate={{
                x: Math.cos((deg * Math.PI) / 180) * 34,
                y: Math.sin((deg * Math.PI) / 180) * 34,
                opacity: 0,
                scale: 0.4,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: "easeOut" }}
            />
          ))}
      </AnimatePresence>
    </motion.button>
  );
});
