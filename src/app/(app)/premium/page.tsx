"use client";

import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Screen, ScreenHeader } from "@/components/ui/controls";
import { HouseGate, type ReadyHouse } from "@/components/house/house-gate";
import { FREE_LIMITS, PLUS_LIMITS, activeTasks, store } from "@/lib/demo-store";
import { BTN, CARD, DISPLAY, FOCUS, MUTED, TONE } from "@/lib/ui";

const INCLUDED = ["Recorrência dinâmica", "Lembretes no celular", "Saúde da Casa"];

function UsageBar({ label, used, limit }: { label: string; used: number; limit: number }) {
  const pct = Math.min(1, used / limit);
  const color = pct >= 1 ? "var(--late-ring)" : pct >= 0.8 ? "var(--soon-ring)" : "var(--ok-ring)";
  return (
    <div className="mt-3">
      <div className="flex justify-between text-[14px]">
        <span>{label}</span>
        <span className={`tabular-nums ${MUTED}`}>
          {used} de {limit}
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--track)]">
        <div
          className="h-full rounded-full transition-[width] duration-[600ms] ease-out"
          style={{ width: `${pct * 100}%`, background: color }}
        />
      </div>
    </div>
  );
}

export default function PremiumPage({ searchParams }: { searchParams: { why?: string } }) {
  return <HouseGate>{(house) => <PremiumContent house={house} why={searchParams.why} />}</HouseGate>;
}

function PremiumContent({ house, why }: { house: ReadyHouse; why?: string }) {
  const router = useRouter();
  const { tasks, members, limits } = house;
  const context =
    why === "tasks"
      ? `Você chegou ao limite de ${limits.tasks} tarefas ativas.`
      : why === "members"
        ? `Sua casa já tem ${limits.members} moradores.`
        : "Mais espaço para a casa crescer.";

  const goBack = () => (window.history.length > 1 ? router.back() : router.push("/hoje"));

  const row = (label: string, free: number, plus: number) => (
    <div className="grid grid-cols-3 items-center border-t border-[color:var(--line)] p-3">
      <span>{label}</span>
      <span className="text-center">{free}</span>
      <span className={`${TONE.ok} rounded-lg py-1 text-center font-semibold`}>{plus}</span>
    </div>
  );

  return (
    <Screen>
      <ScreenHeader title="Casa em Dia Plus" onBack={goBack} />
      <p className="text-[16px] font-medium">{context}</p>

      <div className={`${CARD} mt-4 p-4`}>
        <p className="font-semibold">Seu uso</p>
        <UsageBar label="Tarefas ativas" used={activeTasks(tasks).length} limit={limits.tasks} />
        <UsageBar label="Moradores" used={members.length} limit={limits.members} />
      </div>

      <div className={`${CARD} mt-4 overflow-hidden text-[14.5px]`}>
        <div className="grid grid-cols-3 p-3 font-semibold">
          <span />
          <span className="text-center">Grátis</span>
          <span className="text-center text-[color:var(--brand)]">Plus</span>
        </div>
        {row("Tarefas ativas", FREE_LIMITS.tasks, PLUS_LIMITS.tasks)}
        {row("Moradores", FREE_LIMITS.members, PLUS_LIMITS.members)}
      </div>

      <div className={`${CARD} mt-4 p-4`}>
        <p className={`${DISPLAY} font-semibold`}>Incluído nos dois planos</p>
        <ul className="mt-2 flex flex-col gap-1 p-0 text-[14.5px]">
          {INCLUDED.map((x) => (
            <li key={x} className="flex list-none items-center gap-2">
              <Check size={16} className="text-[color:var(--brand)]" aria-hidden />
              {x}
            </li>
          ))}
        </ul>
      </div>

      <button
        type="button"
        onClick={() => store.showToast("Demonstração: a cobrança ainda não está disponível.")}
        className={`${BTN} mt-6 ${FOCUS}`}
      >
        Quero o Plus
      </button>
      <p className={`mt-2 text-center text-[13px] ${MUTED}`}>Preço a definir</p>
      <button type="button" onClick={goBack} className={`mt-2 w-full py-2 text-center text-[14px] underline ${MUTED} ${FOCUS}`}>
        Agora não
      </button>
    </Screen>
  );
}
