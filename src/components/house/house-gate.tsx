"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Alert, Screen } from "@/components/ui/controls";
import { useHouseContext, type HouseActions, type HouseState } from "@/lib/house/house-provider";
import { BTN, BTN2, FOCUS, MUTED } from "@/lib/ui";

export type ReadyHouse = Extract<HouseState, { status: "ready" }> & HouseActions;

/** Mostra "carregando" ou o erro (com tentar de novo) e só então entrega a casa pronta. */
export function HouseGate({ children }: { children: (house: ReadyHouse) => ReactNode }) {
  const { state, actions } = useHouseContext();

  if (state.status === "loading") {
    return (
      <Screen>
        <p role="status" className={`pt-16 text-center text-[15px] ${MUTED}`}>
          Carregando sua casa…
        </p>
      </Screen>
    );
  }
  if (state.status === "error") {
    return (
      <Screen>
        <div className="flex flex-col gap-3 pt-10">
          <Alert>{state.message}</Alert>
          <button type="button" onClick={() => void actions.reload()} className={`${BTN} ${FOCUS}`}>
            Tentar de novo
          </button>
          {state.sessionExpired && (
            <Link href="/login" className={`${BTN2} ${FOCUS}`}>
              Entrar de novo
            </Link>
          )}
        </div>
      </Screen>
    );
  }
  return <>{children({ ...state, ...actions })}</>;
}
