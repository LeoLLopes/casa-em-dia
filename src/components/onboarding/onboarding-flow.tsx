"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Screen } from "@/components/ui/controls";
import type { ReadyHouse } from "@/components/house/house-gate";
import { buildDraft, draftToRows, newActive, toggleFlag, type Draft, type ProfileFlag } from "@/lib/catalog";
import { store } from "@/lib/demo-store"; // só o aviso (toast)
import { friendlyMessage, isPlanLimitError, logError } from "@/lib/house/errors";
import { ProfileStep } from "./profile-step";
import { ReviewStep } from "./review-step";

export function OnboardingFlow({ house }: { house: ReadyHouse }) {
  const router = useRouter();
  const [step, setStep] = useState<0 | 1>(0);
  const [selected, setSelected] = useState<ProfileFlag[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [items, setItems] = useState<Draft["items"]>([]);
  const [limitError, setLimitError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Vagas do plano (tabela plan_limits) descontando o que a casa já tem ativo
  const existingActive = house.tasks.filter((t) => t.is_active).length;
  const capacity = Math.max(0, house.limits.tasks - existingActive);

  const next = () => {
    // já nasce respeitando o perfil, o que a casa já tem e as vagas do plano
    const d = buildDraft(selected, house.tasks, capacity);
    setDraft(d);
    setItems(d.items);
    setLimitError(false);
    setSaveError(null);
    setStep(1);
  };

  const toggleItem = (key: string) => {
    const target = items.find((i) => i.key === key);
    if (!target || target.existing) return;
    if (!target.active && newActive(items).length >= capacity) {
      setLimitError(true); // aviso amigável: o interruptor não muda
      return;
    }
    setLimitError(false);
    setItems((cur) => cur.map((it) => (it.key === key ? { ...it, active: !it.active } : it)));
  };

  const setInterval_ = (key: string, value: number) =>
    setItems((cur) => cur.map((it) => (it.key === key ? { ...it, interval: value } : it)));

  const start = async () => {
    if (saving) return;
    const rows = draftToRows(items, house.household.timezone);
    if (!rows.length) return;
    setSaving(true);
    setSaveError(null);
    setLimitError(false);
    try {
      // uma única requisição: ou grava a lista inteira ou não grava nada
      await house.createTasks(rows);
      store.showToast("Lista pronta. Bom começo!");
      router.push("/hoje");
    } catch (err) {
      logError("onboarding: gravar a lista", err);
      if (isPlanLimitError(err)) setLimitError(true);
      else setSaveError(friendlyMessage(err));
      setSaving(false);
    }
  };

  return (
    <Screen>
      {/* só opacidade: um transform no ancestral quebraria o rodapé fixo do passo 2 */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          {step === 0 || !draft ? (
            <ProfileStep selected={selected} onToggle={(f) => setSelected((cur) => toggleFlag(cur, f))} onNext={next} />
          ) : (
            <ReviewStep
              draft={draft}
              items={items}
              planLimit={house.limits.tasks}
              existingActive={existingActive}
              limitError={limitError}
              saving={saving}
              saveError={saveError}
              onToggle={toggleItem}
              onInterval={setInterval_}
              onBack={() => setStep(0)}
              onStart={start}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </Screen>
  );
}
