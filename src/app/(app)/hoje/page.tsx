"use client";

import Link from "next/link";
import { useMemo } from "react";
import { HouseGate, type ReadyHouse } from "@/components/house/house-gate";
import { TodayScreen } from "@/components/today/today-screen";
import { Screen } from "@/components/ui/controls";
import { undoableLogs } from "@/lib/house/undo";
import { useNow } from "@/lib/use-now";
import { BTN, BTN2, CARD, DISPLAY, FOCUS, MUTED } from "@/lib/ui";

export default function HojePage() {
  return <HouseGate>{(house) => <HojeContent house={house} />}</HouseGate>;
}

function HojeContent({ house }: { house: ReadyHouse }) {
  // reavalia a cada 15 s para o "desfazer" sumir quando a janela de 10 minutos termina
  const now = useNow(15_000);
  const undoable = useMemo(
    () => undoableLogs(house.tasks, house.activity, house.userId, now),
    [house.tasks, house.activity, house.userId, now],
  );

  if (house.tasks.length === 0) {
    return (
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
    );
  }

  return (
    <TodayScreen
      initialTasks={house.tasks}
      members={house.members}
      currentUserId={house.userId}
      timeZone={house.household.timezone}
      householdName={house.household.name}
      streakDays={0} // a sequência ainda não é calculada no banco
      undoableLogs={undoable}
      // sem doneAt: o banco usa o relógio do servidor
      onPersistLog={(task) => house.completeTask(task)}
      onUndo={(_task, logId) => house.undoLog(logId)}
    />
  );
}
