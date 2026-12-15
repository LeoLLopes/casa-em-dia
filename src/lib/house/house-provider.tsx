"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "../supabase/client";
import { ensureHousehold } from "../supabase/household";
import {
  deleteTask,
  insertTasks,
  registerTaskLog,
  undoTaskLog,
  updateTask,
  type NewTask,
  type TaskPatch,
} from "../tasks-api";
import type { Member, Task } from "../recurrence";
import { DataError, friendlyMessage, isSessionError, logError } from "./errors";
import { updateHouseName as updateHouseNameApi, updateProfileName as updateProfileNameApi } from "./settings-api";
import {
  fetchActivity,
  fetchHousehold,
  fetchMembers,
  fetchPlanLimits,
  fetchTasks,
  fetchWeekCount,
  type ActivityEntry,
  type Household,
  type PlanLimits,
} from "./queries";

export type HouseData = {
  userId: string;
  email: string | null;
  household: Household;
  tasks: Task[];
  members: Member[];
  activity: ActivityEntry[];
  weekDone: number;
  limits: PlanLimits;
};

export type HouseState =
  | { status: "loading" }
  | { status: "error"; message: string; sessionExpired: boolean }
  | ({ status: "ready" } & HouseData);

export type HouseActions = {
  /** Recarrega do banco; se falhar, mostra a tela de erro com "Tentar de novo". */
  reload: () => Promise<void>;
  /** Insere em task_logs (o trigger recalcula a tarefa) e sincroniza. Lança se falhar. */
  completeTask: (task: Task, doneAt?: Date) => Promise<{ logId: string }>;
  undoLog: (logId: string) => Promise<void>;
  createTasks: (rows: Omit<NewTask, "household_id">[]) => Promise<void>;
  saveTask: (id: string, patch: TaskPatch) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
  /** Nome da própria pessoa (profiles). */
  updateProfileName: (name: string) => Promise<void>;
  /** Nome da casa (households). Só o dono consegue; para membro a ação é recusada. */
  updateHouseName: (name: string) => Promise<void>;
  /** Encerra a sessão deste navegador (não derruba os outros aparelhos). */
  signOut: () => Promise<void>;
};

type Ctx = { state: HouseState; actions: HouseActions };
const HouseContext = createContext<Ctx | null>(null);

export function useHouseContext(): Ctx {
  const ctx = useContext(HouseContext);
  if (!ctx) throw new Error("useHouseContext precisa estar dentro de <HouseProvider>");
  return ctx;
}

const REFRESH_AFTER_MS = 30_000;

export function HouseProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<HouseState>({ status: "loading" });
  const supabaseRef = useRef<SupabaseClient | null>(null);
  const userIdRef = useRef<string | null>(null);
  const emailRef = useRef<string | null>(null);
  const dataRef = useRef<HouseData | null>(null);
  const seqRef = useRef(0);
  const lastLoadRef = useRef(0);

  // lança (SUPABASE_ENV_MISSING) se o .env.local estiver vazio; o load() mostra isso na tela
  const client = () => (supabaseRef.current ??= createClient());

  const fetchAll = useCallback(async (): Promise<HouseData> => {
    const supabase = client();
    if (!userIdRef.current) {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) throw new DataError("Sem sessão", { code: "no_session" });
      userIdRef.current = data.user.id;
      emailRef.current = data.user.email ?? null;
    }
    const userId = userIdRef.current;

    let household = await fetchHousehold(supabase, userId);
    if (!household) {
      // logou mas ainda sem casa (ex.: falhou no callback): cria agora, com o fuso do navegador
      await ensureHousehold(supabase, userId, Intl.DateTimeFormat().resolvedOptions().timeZone);
      household = await fetchHousehold(supabase, userId);
      if (!household) throw new DataError("Casa não encontrada depois de criar");
    }
    const [tasks, members, activity, weekDone, limits] = await Promise.all([
      fetchTasks(supabase, household.id),
      fetchMembers(supabase, household.id),
      fetchActivity(supabase, household.id),
      fetchWeekCount(supabase, household.id),
      fetchPlanLimits(supabase, household.plan),
    ]);
    return { userId, email: emailRef.current, household, tasks, members, activity, weekDone, limits };
  }, []);

  /** silent = recarga em segundo plano: se falhar, mantém o que já está na tela. */
  const load = useCallback(
    async (silent: boolean) => {
      const seq = ++seqRef.current;
      try {
        const data = await fetchAll();
        if (seq !== seqRef.current) return; // chegou uma resposta mais nova
        dataRef.current = data;
        lastLoadRef.current = Date.now();
        setState({ status: "ready", ...data });
      } catch (err) {
        logError("carregar a casa", err);
        if (seq !== seqRef.current) return;
        if (silent && dataRef.current) return;
        setState({ status: "error", message: friendlyMessage(err), sessionExpired: isSessionError(err) });
      }
    },
    [fetchAll],
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  // Voltou para o app (aba/PWA) depois de um tempo: confere o banco de novo.
  // Também resolve o "hoje" velho de um app deixado aberto durante a noite.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastLoadRef.current > REFRESH_AFTER_MS) {
        void load(true);
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [load]);

  const requireData = () => {
    const d = dataRef.current;
    if (!d) throw new DataError("Casa ainda não carregada");
    return d;
  };
  const householdId = () => requireData().household.id;

  const actions = useMemo<HouseActions>(
    () => ({
      reload: () => load(false),

      completeTask: async (task, doneAt) => {
        let logId: string;
        try {
          logId = (await registerTaskLog(client(), task, { doneAt })).id;
        } catch (err) {
          logError(`registrar check de "${task.title}"`, err);
          throw err;
        }
        await load(true); // sincroniza com o que o trigger calculou
        return { logId };
      },

      undoLog: async (logId) => {
        try {
          await undoTaskLog(client(), logId);
        } catch (err) {
          logError("desfazer check", err);
          throw err;
        }
        await load(true);
      },

      createTasks: async (rows) => {
        try {
          const hid = householdId();
          await insertTasks(client(), rows.map((r) => ({ ...r, household_id: hid })));
        } catch (err) {
          logError("criar tarefas", err);
          throw err;
        }
        await load(false); // gravou: se a releitura falhar, o erro aparece (não esconde)
      },

      saveTask: async (id, patch) => {
        try {
          await updateTask(client(), id, patch);
        } catch (err) {
          logError("salvar tarefa", err);
          throw err;
        }
        await load(false);
      },

      updateProfileName: async (name) => {
        try {
          await updateProfileNameApi(client(), requireData().userId, name);
        } catch (err) {
          logError("salvar o nome da pessoa", err);
          throw err;
        }
        await load(false);
      },

      updateHouseName: async (name) => {
        try {
          await updateHouseNameApi(client(), householdId(), name);
        } catch (err) {
          logError("salvar o nome da casa", err);
          throw err;
        }
        await load(false);
      },

      signOut: async () => {
        // scope "local": sai só deste navegador (quem usa celular e computador não é deslogado dos dois).
        // A biblioteca apaga a sessão local ANTES de avisar o servidor, então a saída deste aparelho
        // não depende da rede. Se o servidor não confirmar a revogação, só registramos o erro.
        const { error } = await client().auth.signOut({ scope: "local" });
        if (error) logError("sair: este aparelho saiu, mas o servidor não confirmou a revogação", error);
      },

      removeTask: async (id) => {
        try {
          await deleteTask(client(), id);
        } catch (err) {
          logError("excluir tarefa", err);
          throw err;
        }
        await load(false);
      },
    }),
    [load],
  );

  const value = useMemo(() => ({ state, actions }), [state, actions]);
  return <HouseContext.Provider value={value}>{children}</HouseContext.Provider>;
}
