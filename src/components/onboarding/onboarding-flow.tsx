"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Screen } from "@/components/ui/controls";
import type { ReadyHouse } from "@/components/house/house-gate";
import { store } from "@/lib/demo-store"; // só o aviso (toast)
import { friendlyMessage, isPlanLimitError, logError } from "@/lib/house/errors";
import { buildDraft, draftToRows, type DraftItem, type ProfileKey } from "@/lib/templates";
import { ProfileStep } from "./profile-step";
import { ReviewStep } from "./review-step";

export function OnboardingFlow({ house }: { house: ReadyHouse }) {
  const router = useRouter();
  const [step, setStep] = useState<0 | 1>(0);
  const [selected, setSelected] = useState<ProfileKey[]>(["gatos"]);
  const [items, setItems] = useState<DraftItem[]>([]);
  const [limitError, setLimitError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Vagas do plano (tabela plan_limits) descontando o que a casa já tem ativo
  const existingActive = house.tasks.filter((t) => t.is_active).length;
  const capacity = Math.max(0, house.limits.tasks - existingActive);

  const toggleProfile = (k: ProfileKey) =>
    setSelected((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]));

  const next = () => {
    // já nasce respeitando as vagas do plano (descontando as tarefas que a casa tem ativas)
    setItems(buildDraft(selected).map((it, i) => ({ ...it, active: i < capacity })));
    setLimitError(false);
    setStep(1);
  };

  const toggleItem = (index: number) => {
    const target = items[index];
    if (!target.active && items.filter((i) => i.active).length >= capacity) {
      setLimitError(true);
      return;
    }
    setLimitError(false);
    setItems((cur) => cur.map((it, i) => (i === index ? { ...it, active: !it.active } : it)));
  };

  const setInterval_ = (index: number, value: number) =>
    setItems((cur) => cur.map((it, i) => (i === index ? { ...it, interval: value } : it)));

  const start = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    setLimitError(false);
    try {
      // uma única requisição: ou grava a lista inteira ou não grava nada
      await house.createTasks(draftToRows(items, house.household.timezone));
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
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          {step === 0 ? (
            <ProfileStep selected={selected} onToggle={toggleProfile} onNext={next} />
          ) : (
            <ReviewStep
              items={items}
              limitError={limitError}
              limit={capacity}
              existingActive={existingActive}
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
