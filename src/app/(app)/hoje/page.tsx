"use client";

import Link from "next/link";
import { HouseGate } from "@/components/house/house-gate";
import { TodayScreen } from "@/components/today/today-screen";
import { Screen } from "@/components/ui/controls";
import { BTN, BTN2, CARD, DISPLAY, FOCUS, MUTED } from "@/lib/ui";

export default function HojePage() {
  return (
    <HouseGate>
      {(house) =>
        house.tasks.length === 0 ? (
          <Screen>
            <div className={`${CARD} mt-6 p-5`}>
              <p className={`${DISPLAY} text-[20px] font-bold`}>Sua casa ainda não tem tarefas</p>
              <p className={`mt-1 text-[14.5px] ${MUTED}`}>Escolha um modelo e comece em 30 segundos.</p>
              <Link href="/onboarding" className={`${BTN} mt-4 ${FOCUS}`}>
                Escolher modelo
              </Link>
              <Link href="/configuracao-tarefa" className={`${BTN2} mt-2 ${FOCUS}`}>
                Criar uma tarefa
              </Link>
            </div>
          </Screen>
        ) : (
          <TodayScreen
            initialTasks={house.tasks}
            members={house.members}
            currentUserId={house.userId}
            timeZone={house.household.timezone}
            householdName={house.household.name}
            streakDays={0} // a sequência ainda não é calculada no banco (próxima etapa)
            // sem doneAt: o banco usa o relógio do servidor
            onPersistLog={(task) => house.completeTask(task)}
          />
        )
      }
    </HouseGate>
  );
}
