"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Alert, Screen, ScreenHeader, Stepper, Switch } from "@/components/ui/controls";
import { EmojiPicker } from "@/components/ui/emoji-picker";
import { DEFAULT_EMOJI } from "@/lib/emojis";
import { HouseGate, type ReadyHouse } from "@/components/house/house-gate";
import { store } from "@/lib/demo-store"; // só o aviso (toast)
import { friendlyMessage, isPlanLimitError, logError } from "@/lib/house/errors";
import { getTaskStatus, toLocalYmd, type Task } from "@/lib/recurrence";
import { BTN, BTN2, CARD, FOCUS, MUTED, TONE } from "@/lib/ui";

const QUICK = [1, 2, 3, 7, 14, 30];

export function TaskConfigScreen({ taskId, backTo = "/hoje" }: { taskId?: string; backTo?: string }) {
  return <HouseGate>{(house) => <TaskConfigContent house={house} taskId={taskId} backTo={backTo} />}</HouseGate>;
}

function TaskConfigContent({ house, taskId, backTo }: { house: ReadyHouse; taskId?: string; backTo: string }) {
  const found = taskId ? house.tasks.find((t) => t.id === taskId) : undefined;
  // Guarda a última versão vista, para a tela não "piscar" depois de excluir
  const kept = useRef<Task | undefined>(found);
  if (found) kept.current = found;
  const existing = found ?? kept.current;

  if (taskId && !existing) {
    return (
      <Screen>
        <ScreenHeader title="Editar tarefa" backHref={backTo} />
        <p className={`${CARD} p-4 text-[14.5px]`}>
          Não encontrei essa tarefa.{" "}
          <Link href="/configuracao-tarefa" className="font-semibold underline">
            Criar uma nova
          </Link>
        </p>
      </Screen>
    );
  }
  return <TaskForm house={house} existing={existing} backTo={backTo} />;
}

function TaskForm({ house, existing, backTo }: { house: ReadyHouse; existing?: Task; backTo: string }) {
  const router = useRouter();
  const tasks = house.tasks;
  const [title, setTitle] = useState(existing?.title ?? "");
  const [emoji, setEmoji] = useState(existing?.emoji ?? DEFAULT_EMOJI);
  const [interval, setIntervalDays] = useState(existing?.interval_days ?? 7);
  const [active, setActive] = useState(existing?.is_active ?? true);
  const [error, setError] = useState<null | "name" | "limit">(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const othersActive = tasks.filter((t) => t.is_active && t.id !== existing?.id).length;
  const statusLabel = existing ? getTaskStatus(existing, house.household.timezone).label : "Vence hoje";

  async function save() {
    if (saving) return;
    if (!title.trim()) return setError("name");
    if (active && othersActive >= house.limits.tasks) return setError("limit");
    const patch = { title: title.trim(), emoji: emoji || DEFAULT_EMOJI, interval_days: interval, is_active: active };
    setSaving(true);
    setSaveError(null);
    try {
      if (existing) {
        await house.saveTask(existing.id, patch);
      } else {
        await house.createTasks([
          {
            ...patch,
            category: "casa",
            micro_key: null,
            template_key: null,
            next_due_on: toLocalYmd(new Date(), house.household.timezone),
          },
        ]);
      }
      store.showToast("Tarefa salva");
      router.push(backTo);
    } catch (err) {
      logError("configuração: salvar tarefa", err);
      if (isPlanLimitError(err)) setError("limit");
      else setSaveError(friendlyMessage(err));
      setSaving(false);
    }
  }

  async function remove() {
    if (!existing || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      await house.removeTask(existing.id);
      store.showToast("Tarefa excluída");
      router.push(backTo);
    } catch (err) {
      logError("configuração: excluir tarefa", err);
      setSaveError(friendlyMessage(err));
      setConfirmDelete(false);
      setSaving(false);
    }
  }


  return (
    <Screen>
      <ScreenHeader title={existing ? "Editar tarefa" : "Nova tarefa"} backHref={backTo} />

      <div className="flex flex-col gap-4">
        {/* mesma estrutura nas duas colunas: rótulo acima, controle de 56 px abaixo */}
        <div className="grid grid-cols-[3.5rem_1fr] items-start gap-3">
          <div>
            <span id="icon-label" className={`mb-1 block text-[13px] ${MUTED}`}>
              Ícone
            </span>
            <EmojiPicker value={emoji} onChange={setEmoji} labelledBy="icon-label" />
          </div>
          <div>
            <label htmlFor="task-name" className={`mb-1 block text-[13px] ${MUTED}`}>
              Nome
            </label>
            <input
              id="task-name"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error === "name") setError(null);
              }}
              maxLength={80}
              placeholder="Ex.: Trocar a água dos gatos"
              aria-invalid={error === "name"}
              className={`${CARD} block h-14 w-full px-3 ${FOCUS} ${error === "name" ? "!border-[color:var(--late-ring)]" : ""}`}
            />
          </div>
        </div>
        {error === "name" && <Alert>Dê um nome à tarefa.</Alert>}

        <div className={`${CARD} p-4`}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold">Repetir a cada</span>
            <Stepper value={interval} onChange={setIntervalDays} label="frequência" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setIntervalDays(n)}
                aria-pressed={interval === n}
                className={`rounded-full border px-3 py-1.5 text-[13px] font-medium ${FOCUS} ${
                  interval === n
                    ? "border-[color:var(--brand)] bg-[var(--brand)] text-white"
                    : "border-[color:var(--line)] bg-[var(--card)]"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <p className={`mt-3 text-[13px] ${MUTED}`}>O ciclo recomeça a partir do dia em que a tarefa for feita.</p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold">Tarefa ativa</p>
            <p className={`text-[12.5px] ${MUTED}`}>Pausadas saem de Hoje e não contam na Saúde da Casa.</p>
          </div>
          <Switch
            checked={active}
            onChange={(v) => {
              setActive(v);
              if (error === "limit") setError(null);
            }}
            label="Tarefa ativa"
          />
        </div>

        {error === "limit" && (
          <Alert>
            Você atingiu o limite de {house.limits.tasks} tarefas ativas do seu plano.{" "}
            <Link href="/premium?why=tasks" className="font-semibold underline">
              Conhecer o Plus
            </Link>
          </Alert>
        )}

        <div className={`${CARD} p-4 text-[14px]`}>
          <p>
            Agora: <b>{statusLabel}</b>
          </p>
          {existing && (
            <p className={`mt-1 text-[13px] ${MUTED}`}>A nova frequência passa a valer no próximo “Feito”.</p>
          )}
        </div>

        {saveError && <Alert>{saveError}</Alert>}
        <button type="button" onClick={save} disabled={saving} className={`${BTN} ${FOCUS}`}>
          {saving ? "Salvando…" : "Salvar"}
        </button>

        {existing && !confirmDelete && (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className={`${BTN2} text-[color:var(--late-fg)] ${FOCUS}`}
          >
            Excluir tarefa
          </button>
        )}
        {confirmDelete && (
          <motion.div
            role="alertdialog"
            aria-label="Confirmar exclusão"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            transition={{ duration: 0.2 }}
            className={`${TONE.late} overflow-hidden rounded-2xl`}
          >
            <div className="p-4">
              <p className="font-semibold">Excluir esta tarefa?</p>
              <p className="text-[13.5px]">O histórico dela some junto.</p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => setConfirmDelete(false)} className={`${BTN2} ${FOCUS}`}>
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={remove}
                  className={`block w-full rounded-[14px] bg-[var(--late-ring)] px-4 py-3.5 font-semibold text-white ${FOCUS}`}
                >
                  Excluir
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {!existing && (
          <details className={`${CARD} p-4`}>
            <summary className={`cursor-pointer text-[14px] font-medium ${FOCUS}`}>Editar outra tarefa</summary>
            <ul className="mt-3 flex flex-col gap-1 p-0">
              {tasks.map((t) => (
                <li key={t.id} className="list-none">
                  <Link
                    href={`/configuracao-tarefa?id=${t.id}`}
                    className={`flex items-center gap-2 rounded-xl p-2 text-[14px] ${FOCUS}`}
                  >
                    <span aria-hidden>{t.emoji}</span>
                    <span className="flex-1 truncate">{t.title}</span>
                    {!t.is_active && <span className={`text-[12.5px] ${MUTED}`}>Pausada</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </Screen>
  );
}
