"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { Alert, Screen, ScreenHeader, Switch } from "@/components/ui/controls";
import type { ReadyHouse } from "@/components/house/house-gate";
import { goToLogin } from "@/lib/auth/leave";
import { store } from "@/lib/demo-store"; // só o aviso (toast)
import { friendlyMessage, isPlanLimitError, logError } from "@/lib/house/errors";
import { NAME_MAX, cleanName, validateName } from "@/lib/house/validation";
import type { Task } from "@/lib/recurrence";
import { BTN, BTN2, CARD, DISPLAY, FOCUS, MUTED } from "@/lib/ui";

const INPUT = `${CARD} mt-1 h-14 w-full px-3 ${FOCUS}`;

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-7">
      <h2 id={id} className={`${DISPLAY} mb-3 text-[19px] font-semibold`}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Campo de nome com validação, estado "salvando" e erro visível. */
function NameForm({
  label,
  kind,
  initial,
  onSave,
  success,
  saveLabel,
}: {
  label: string;
  kind: "pessoa" | "casa";
  initial: string;
  onSave: (name: string) => Promise<void>;
  success: string;
  saveLabel: string;
}) {
  const [value, setValue] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = cleanName(value) !== initial;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const invalid = validateName(value, kind);
    if (invalid) return setError(invalid);
    setSaving(true);
    setError(null);
    try {
      await onSave(cleanName(value));
      setValue(cleanName(value));
      store.showToast(success);
    } catch (err) {
      setError(friendlyMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <label className="block">
        <span className={`text-[13px] ${MUTED}`}>{label}</span>
        <input
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          maxLength={NAME_MAX}
          aria-invalid={!!error}
          className={`${INPUT} ${error ? "!border-[color:var(--late-ring)]" : ""}`}
        />
      </label>
      {error && <Alert>{error}</Alert>}
      <button type="submit" disabled={!dirty || saving} className={`${BTN} ${FOCUS}`}>
        {saving ? "Salvando…" : saveLabel}
      </button>
    </form>
  );
}

function TaskRow({ task, busy, onToggle }: { task: Task; busy: boolean; onToggle: (next: boolean) => void }) {
  return (
    <li className={`${CARD} flex list-none items-center gap-3 p-3 ${task.is_active ? "" : "opacity-70"}`}>
      <Link
        href={`/configuracao-tarefa?id=${task.id}&from=configuracoes`}
        className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl ${FOCUS}`}
      >
        <span className="text-2xl" aria-hidden>
          {task.emoji}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{task.title}</span>
          <span className={`block text-[12.5px] ${MUTED}`}>
            {task.is_active ? "" : "Pausada · "}a cada {task.interval_days} {task.interval_days === 1 ? "dia" : "dias"}
          </span>
        </span>
      </Link>
      <div className={busy ? "pointer-events-none opacity-50" : ""}>
        <Switch
          checked={task.is_active}
          onChange={onToggle}
          label={`${task.is_active ? "Pausar" : "Reativar"} ${task.title}`}
        />
      </div>
    </li>
  );
}

export function SettingsScreen({ house }: { house: ReadyHouse }) {
  const me = house.members.find((m) => m.user_id === house.userId);
  const isOwner = house.household.role === "owner";
  const active = house.tasks.filter((t) => t.is_active);
  const paused = house.tasks.filter((t) => !t.is_active);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [taskError, setTaskError] = useState<{ text: string; limit: boolean } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState<string | null>(null);

  async function toggle(task: Task, next: boolean) {
    if (busyId) return;
    setTaskError(null);
    if (next && active.length >= house.limits.tasks) {
      return setTaskError({ text: `Você atingiu o limite de ${house.limits.tasks} tarefas ativas do seu plano.`, limit: true });
    }
    setBusyId(task.id);
    try {
      await house.saveTask(task.id, { is_active: next });
    } catch (err) {
      logError(`configurações: ${next ? "reativar" : "pausar"} tarefa`, err);
      setTaskError({ text: friendlyMessage(err), limit: isPlanLimitError(err) });
    } finally {
      setBusyId(null);
    }
  }

  async function leave() {
    setLeaving(true);
    setLeaveError(null);
    try {
      await house.signOut();
      goToLogin();
    } catch (err) {
      const msg = friendlyMessage(err);
      setLeaveError(msg.startsWith("Não consegui salvar") ? "Não consegui sair. Tente de novo." : msg);
      setLeaving(false);
    }
  }

  return (
    <Screen>
      <ScreenHeader title="Perfil e casa" backHref="/hoje" />

      <Section id="sec-you" title="Você">
        <NameForm
          label="Seu nome"
          kind="pessoa"
          initial={me?.display_name ?? ""}
          onSave={house.updateProfileName}
          success="Nome atualizado"
          saveLabel="Salvar meu nome"
        />
      </Section>

      <Section id="sec-house" title="Casa">
        {isOwner ? (
          <NameForm
            label="Nome da casa"
            kind="casa"
            initial={house.household.name}
            onSave={house.updateHouseName}
            success="Nome da casa atualizado"
            saveLabel="Salvar nome da casa"
          />
        ) : (
          <div className={`${CARD} p-4`}>
            <p className={`text-[13px] ${MUTED}`}>Nome da casa</p>
            <p className="mt-1 font-semibold">{house.household.name}</p>
            <p className={`mt-2 text-[13px] ${MUTED}`}>Só quem criou a casa pode mudar o nome dela.</p>
          </div>
        )}
      </Section>

      <Section id="sec-tasks" title="Tarefas da casa">
        <p className={`-mt-2 mb-3 text-[13px] ${MUTED}`}>
          {active.length} {active.length === 1 ? "ativa" : "ativas"} de {house.limits.tasks} no seu plano
          {paused.length > 0 ? ` · ${paused.length} ${paused.length === 1 ? "pausada" : "pausadas"}` : ""}
        </p>
        {taskError && (
          <div className="mb-3">
            <Alert>
              {taskError.text}
              {taskError.limit && (
                <>
                  {" "}
                  <Link href="/premium?why=tasks" className="font-semibold underline">
                    Conhecer o Plus
                  </Link>
                </>
              )}
            </Alert>
          </div>
        )}
        {house.tasks.length === 0 ? (
          <p className={`${CARD} p-4 text-[14.5px] ${MUTED}`}>Sua casa ainda não tem tarefas.</p>
        ) : (
          <>
            {active.length > 0 && (
              <ul className="flex flex-col gap-2 p-0" aria-label="Tarefas ativas">
                {active.map((t) => (
                  <TaskRow key={t.id} task={t} busy={busyId === t.id} onToggle={(n) => toggle(t, n)} />
                ))}
              </ul>
            )}
            {paused.length > 0 && (
              <>
                <h3 className={`mb-2 mt-5 text-[14px] font-semibold ${MUTED}`}>Pausadas</h3>
                <ul className="flex flex-col gap-2 p-0" aria-label="Tarefas pausadas">
                  {paused.map((t) => (
                    <TaskRow key={t.id} task={t} busy={busyId === t.id} onToggle={(n) => toggle(t, n)} />
                  ))}
                </ul>
              </>
            )}
          </>
        )}
        <Link href="/configuracao-tarefa?from=configuracoes" className={`${BTN} mt-4 ${FOCUS}`}>
          Nova tarefa
        </Link>
        <Link href="/onboarding" className={`mt-3 block text-center text-[13px] underline ${MUTED} ${FOCUS}`}>
          Adicionar tarefas de um modelo
        </Link>
      </Section>

      <Section id="sec-account" title="Conta">
        <div className={`${CARD} p-4`}>
          <p className={`text-[13px] ${MUTED}`}>Conectado como</p>
          <p className="mt-1 break-all font-semibold">{house.email ?? "—"}</p>
        </div>
        {leaveError && (
          <div className="mt-3">
            <Alert>{leaveError}</Alert>
          </div>
        )}
        <button
          type="button"
          onClick={leave}
          disabled={leaving}
          className={`${BTN2} mt-3 text-[color:var(--late-fg)] ${FOCUS}`}
        >
          {leaving ? "Saindo…" : "Sair"}
        </button>
      </Section>
    </Screen>
  );
}
