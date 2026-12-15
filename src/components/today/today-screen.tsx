"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { Plus, UserRound, Volume2, VolumeX } from "lucide-react";
import { IconLink } from "@/components/ui/icon-link";
import { TaskCard } from "./task-card";
import { useCelebration } from "@/hooks/use-celebration";
import { friendlyMessage } from "@/lib/house/errors";
import { MILESTONE_MESSAGES, gratitudeLine } from "@/lib/microcopy";
import {
  applyLog,
  compareTasks,
  getTaskStatus,
  relativeDay,
  toLocalYmd,
  type Level,
  type Member,
  type Task,
} from "@/lib/recurrence";

type Props = {
  initialTasks: Task[];
  members: Member[];
  currentUserId: string;
  timeZone: string;
  householdName: string;
  /** dias seguidos com a casa sem atrasos (vem do servidor) */
  streakDays?: number;
  /**
   * Persiste o log no Supabase. Se rejeitar, a UI desfaz a atualização otimista.
   * Sem esta prop, o componente roda em modo demonstração.
   */
  onPersistLog?: (task: Task, doneAt: Date) => Promise<{ logId: string } | void>;
  /** Desfaz um check (apaga o log). Sem esta prop, o "Desfazer" não aparece. */
  onUndo?: (task: Task, logId: string) => Promise<void>;
  /** taskId → logId dos checks desfazíveis agora (vem do banco; vale também depois de F5). */
  undoableLogs?: Record<string, string>;
};

/** tempo em que o cartão fica na posição antiga, para a celebração ser vista */
const SETTLE_MS = 1700;

function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

export function TodayScreen({
  initialTasks,
  members,
  currentUserId,
  timeZone,
  householdName,
  streakDays = 0,
  onPersistLog,
  onUndo,
  undoableLogs,
}: Props) {
  const [tasks, setTasks] = useState(initialTasks);
  // Fonte da verdade = banco. Quando o provider recarrega, adotamos os dados novos,
  // exceto enquanto há gravação em andamento (senão o estado otimista "piscaria" de volta).
  // Se a gravação falha, remontamos o cartão: isso cancela a celebração que já estava tocando.
  const [resetKeys, setResetKeys] = useState<Record<string, number>>({});
  const latestTasks = useRef(initialTasks);
  const inflight = useRef(0);
  useEffect(() => {
    latestTasks.current = initialTasks;
    if (inflight.current === 0) setTasks(initialTasks);
  }, [initialTasks]);
  /** id → nível anterior; mantém o cartão na seção antiga durante a celebração */
  const [pinned, setPinned] = useState<Record<string, Level>>({});
  const [toast, setToast] = useState<{ text: string; action?: { label: string; onClick: () => void } } | null>(null);
  const [undoingId, setUndoingId] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();
  const { celebrate, soundEnabled, toggleSound } = useCelebration();

  const active = useMemo(() => tasks.filter((t) => t.is_active), [tasks]);

  const health = useMemo(() => {
    if (!active.length) return 100;
    const onTime = active.filter((t) => getTaskStatus(t, timeZone).level !== "late").length;
    return Math.round((onTime / active.length) * 100);
  }, [active, timeZone]);

  const effectiveLevel = useCallback(
    (t: Task): Level => pinned[t.id] ?? getTaskStatus(t, timeZone).level,
    [pinned, timeZone],
  );

  const { needsAttention, upToDate } = useMemo(() => {
    const sorted = [...active].sort((a, b) => compareTasks(a, b, timeZone));
    return {
      needsAttention: sorted.filter((t) => effectiveLevel(t) !== "ok"),
      upToDate: sorted.filter((t) => effectiveLevel(t) === "ok"),
    };
  }, [active, timeZone, effectiveLevel]);

  // Progresso do dia, "tudo em ordem" apontando o amanhã e gratidão (dados dos próprios tasks)
  const { pendingNow, doneToday, doneByMe, thanks } = useMemo(() => {
    const today = toLocalYmd(new Date(), timeZone);
    const doneTodayTasks = active.filter(
      (t) => t.last_done_at && toLocalYmd(t.last_done_at, timeZone) === today,
    );
    const other = active
      .filter((t) => {
        if (!t.last_done_by || t.last_done_by === currentUserId || !t.last_done_at) return false;
        const when = relativeDay(t.last_done_at, timeZone);
        return when === "hoje" || when === "ontem";
      })
      .sort((a, b) => new Date(b.last_done_at!).getTime() - new Date(a.last_done_at!).getTime())[0];
    const who = other && members.find((m) => m.user_id === other.last_done_by)?.display_name;
    return {
      // usa o nível real (não o "fixado"), para o número cair no instante do check
      pendingNow: active.filter((t) => getTaskStatus(t, timeZone).level !== "ok").length,
      doneToday: doneTodayTasks.length,
      doneByMe: doneTodayTasks.filter((t) => t.last_done_by === currentUserId).length,
      thanks: other
        ? gratitudeLine(who ?? "Alguém", other.title, relativeDay(other.last_done_at!, timeZone))
        : null,
    };
  }, [active, members, currentUserId, timeZone]);

  const nextUp = upToDate[0];
  const nextDays = nextUp ? getTaskStatus(nextUp, timeZone).daysLeft : 0;
  const clearLine = [
    doneByMe > 0 ? `Hoje você fez ${doneByMe} ${doneByMe === 1 ? "tarefa" : "tarefas"}.` : null,
    nextUp ? `Próxima: ${nextUp.title}, ${nextDays === 1 ? "amanhã" : `em ${nextDays} dias`}.` : null,
  ]
    .filter(Boolean)
    .join(" ");

  // com ação ("Desfazer") o aviso fica mais tempo na tela, para dar tempo de tocar
  const showToast = (text: string, action?: { label: string; onClick: () => void }) => {
    clearTimeout(toastTimer.current);
    setToast({ text, action });
    toastTimer.current = setTimeout(() => setToast(null), action ? 6000 : 3200);
  };

  const handleUndo = async (task: Task, logId: string) => {
    if (!onUndo || undoingId) return;
    setUndoingId(task.id);
    clearTimeout(toastTimer.current);
    setToast(null); // fecha o aviso que oferecia o desfazer
    try {
      await onUndo(task, logId); // o provider já relê o banco: o cartão volta ao estado anterior
      setResetKeys((k) => ({ ...k, [task.id]: (k[task.id] ?? 0) + 1 })); // cancela celebração em curso
      showToast("Check desfeito.");
    } catch (err) {
      showToast(friendlyMessage(err));
    } finally {
      setUndoingId(null);
    }
  };

  const handleComplete = useCallback(
    (task: Task, origin: { x: number; y: number }) => {
      const doneAt = new Date();
      const previous = task;
      const previousLevel = getTaskStatus(task, timeZone).level;

      // 1) Recorrência dinâmica: o novo ciclo começa AGORA (UI otimista)
      const next = tasks.map((t) =>
        t.id === task.id ? applyLog(t, { doneAt, doneBy: currentUserId }, timeZone) : t,
      );
      setTasks(next);
      setPinned((p) => ({ ...p, [task.id]: previousLevel }));
      setTimeout(
        () =>
          setPinned((p) => {
            const { [task.id]: _drop, ...rest } = p;
            return rest;
          }),
        SETTLE_MS,
      );

      // 2) Marco: acabou a lista de pendências → confete + mensagem especial
      const stillPending = next.some(
        (t) => t.is_active && t.id !== task.id && getTaskStatus(t, timeZone).level !== "ok",
      );
      const wasPending = previousLevel !== "ok";
      const clearedTheHouse = wasPending && !stillPending;

      void celebrate({ milestone: clearedTheHouse, origin });
      if (clearedTheHouse && !onPersistLog) setTimeout(() => showToast(MILESTONE_MESSAGES.house_clear), 600);

      // 3) Persistência (o log já é registrado no console pelo provider). Em erro: reverte e AVISA o motivo.
      if (onPersistLog) {
        inflight.current += 1;
        onPersistLog(task, doneAt)
          .then(
            (res) => {
              // gravou: confirma e oferece o Desfazer (o banco aceita por 10 min)
              const logId = res && typeof res === "object" ? res.logId : undefined;
              const text = clearedTheHouse
                ? MILESTONE_MESSAGES.house_clear
                : `Feito! Próxima vez em ${task.interval_days} ${task.interval_days === 1 ? "dia" : "dias"}.`;
              showToast(text, logId && onUndo ? { label: "Desfazer", onClick: () => void handleUndo(task, logId) } : undefined);
            },
            (err: unknown) => {
              setTasks((cur) => cur.map((t) => (t.id === previous.id ? previous : t)));
              setPinned((p) => {
                const { [task.id]: _drop, ...rest } = p;
                return rest;
              });
              setResetKeys((k) => ({ ...k, [task.id]: (k[task.id] ?? 0) + 1 }));
              showToast(friendlyMessage(err));
            },
          )
          .finally(() => {
            inflight.current -= 1;
            // terminou tudo: volta a refletir exatamente o que está no banco
            if (inflight.current === 0) setTasks(latestTasks.current);
          });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tasks, timeZone, currentUserId, celebrate, onPersistLog, onUndo, undoingId],
  );

  const renderCard = (t: Task) => (
    <TaskCard
      key={`${t.id}:${resetKeys[t.id] ?? 0}`}
      task={t}
      timeZone={timeZone}
      members={members}
      currentUserId={currentUserId}
      onComplete={handleComplete}
      canUndo={!!undoableLogs?.[t.id] && !!onUndo}
      undoing={undoingId === t.id}
      onUndo={() => {
        const logId = undoableLogs?.[t.id];
        if (logId) void handleUndo(t, logId);
      }}
    />
  );

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
      <header className="mb-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[14px]" style={{ color: "var(--muted)" }}>
              {greeting()}, {householdName}
            </p>
            <h1 className="font-[family-name:var(--font-display)] text-[34px] font-bold leading-[1.05] tracking-tight">
              Hoje na casa
            </h1>
            {active.length > 0 && <DayProgress pending={pendingNow} done={doneToday} />}
            {thanks && (
              <p className="mt-1 text-[13px]" style={{ color: "var(--muted)" }}>
                {thanks}
              </p>
            )}
          </div>
          <div className="flex shrink-0 gap-2">
            <IconLink href="/configuracao-tarefa" label="Nova tarefa">
              <Plus size={18} />
            </IconLink>
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? "Desligar som de conquista" : "Ligar som de conquista"}
            className="grid h-10 w-10 place-items-center rounded-full border outline-none focus-visible:ring-2"
            style={{ borderColor: "var(--line)", background: "var(--card)", color: "var(--muted)" }}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
            <IconLink href="/configuracoes" label="Perfil e configurações">
              <UserRound size={18} />
            </IconLink>
          </div>
        </div>

        <HouseHealth value={health} streakDays={streakDays} />
      </header>

      {active.length === 0 && (
        <p className="rounded-2xl border p-5 text-[15px]" style={{ borderColor: "var(--line)", background: "var(--card)" }}>
          Nenhuma tarefa ativa ainda. Escolha um modelo para começar em 30 segundos.
        </p>
      )}

      {needsAttention.length > 0 && (
        <section aria-labelledby="sec-attention" className="mb-7">
          <h2 id="sec-attention" className="mb-3 font-[family-name:var(--font-display)] text-[19px] font-semibold">
            Pede um tempinho
            <span className="ml-2 text-[14px] font-medium" style={{ color: "var(--muted)" }}>
              {needsAttention.length}
            </span>
          </h2>
          <ul className="flex flex-col gap-2.5 p-0">{needsAttention.map(renderCard)}</ul>
        </section>
      )}

      {needsAttention.length === 0 && active.length > 0 && (
        <div
          className="mb-7 rounded-2xl p-4"
          style={{ background: "var(--ok-bg)", color: "var(--ok-fg)" }}
        >
          <p className="text-[15px] font-medium">{MILESTONE_MESSAGES.house_clear}</p>
          {clearLine && <p className="mt-1 text-[13.5px]">{clearLine}</p>}
        </div>
      )}

      {upToDate.length > 0 && (
        <section aria-labelledby="sec-ok">
          <h2 id="sec-ok" className="mb-3 font-[family-name:var(--font-display)] text-[19px] font-semibold">
            Em dia
            <span className="ml-2 text-[14px] font-medium" style={{ color: "var(--muted)" }}>
              {upToDate.length}
            </span>
          </h2>
          <ul className="flex flex-col gap-2.5 p-0">{upToDate.map(renderCard)}</ul>
        </section>
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-md items-center gap-3 rounded-2xl px-4 py-3 text-[14.5px] font-medium shadow-lg"
            style={{ background: "var(--ink)", color: "var(--paper)" }}
          >
            <span className="flex-1">{toast.text}</span>
            {toast.action && (
              <button
                type="button"
                onClick={toast.action.onClick}
                className="shrink-0 font-semibold underline outline-none focus-visible:ring-2"
              >
                {toast.action.label}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

/* Linha de progresso do dia: o número "pula" a cada check; zerado vira "Dia fechado." */
function DayProgress({ pending, done }: { pending: number; done: number }) {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);

  if (pending === 0) {
    return (
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="mt-1 text-[14px] font-medium"
        style={{ color: "var(--ok-fg)" }}
      >
        Dia fechado.
      </motion.p>
    );
  }
  return (
    <p className="mt-1 text-[14px]" style={{ color: "var(--muted)" }}>
      <motion.span
        key={pending}
        initial={mounted.current ? { scale: 1.35 } : false}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 500, damping: 18 }}
        className="inline-block font-semibold tabular-nums"
        style={{ color: "var(--ink)" }}
      >
        {pending}
      </motion.span>{" "}
      {pending === 1 ? "pede um tempinho" : "pedem um tempinho"}
      {done > 0 && ` · ${done} ${done === 1 ? "feita" : "feitas"} hoje`}
    </p>
  );
}

/* Saúde da Casa: barra cooperativa, sem ranking entre moradores */
function HouseHealth({ value, streakDays }: { value: number; streakDays: number }) {
  return (
    <Link
      href="/saude-da-casa"
      className="mt-5 block rounded-2xl border p-3.5 outline-none focus-visible:ring-2"
      style={{ borderColor: "var(--line)", background: "var(--card)" }}
    >
      <div className="flex items-baseline justify-between">
        <p className="text-[14px] font-medium">Saúde da Casa</p>
        <p className="font-[family-name:var(--font-display)] text-[20px] font-bold tabular-nums">{value}%</p>
      </div>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full"
        style={{ background: "var(--track)" }}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Saúde da Casa"
      >
        <motion.div
          className="h-full rounded-full"
          style={{ background: value >= 80 ? "var(--ok-ring)" : value >= 50 ? "var(--soon-ring)" : "var(--late-ring)" }}
          initial={false}
          animate={{ width: `${value}%` }}
          transition={{ type: "spring", stiffness: 140, damping: 22 }}
        />
      </div>
      {streakDays > 0 && (
        <p className="mt-2 text-[12.5px]" style={{ color: "var(--muted)" }}>
          {streakDays} {streakDays === 1 ? "dia" : "dias"} com a casa em ordem
        </p>
      )}
    </Link>
  );
}
