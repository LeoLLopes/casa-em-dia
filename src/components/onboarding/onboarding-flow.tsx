"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Screen } from "@/components/ui/controls";
import { FREE_LIMITS, store } from "@/lib/demo-store";
import { buildDraft, draftToTasks, type DraftItem, type ProfileKey } from "@/lib/templates";
import { ProfileStep } from "./profile-step";
import { ReviewStep } from "./review-step";

export function OnboardingFlow() {
  const router = useRouter();
  const [step, setStep] = useState<0 | 1>(0);
  const [selected, setSelected] = useState<ProfileKey[]>(["gatos"]);
  const [items, setItems] = useState<DraftItem[]>([]);
  const [limitError, setLimitError] = useState(false);

  const toggleProfile = (k: ProfileKey) =>
    setSelected((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]));

  const next = () => {
    setItems(buildDraft(selected));
    setLimitError(false);
    setStep(1);
  };

  const toggleItem = (index: number) => {
    const target = items[index];
    if (!target.active && items.filter((i) => i.active).length >= FREE_LIMITS.tasks) {
      setLimitError(true);
      return;
    }
    setLimitError(false);
    setItems((cur) => cur.map((it, i) => (i === index ? { ...it, active: !it.active } : it)));
  };

  const setInterval_ = (index: number, value: number) =>
    setItems((cur) => cur.map((it, i) => (i === index ? { ...it, interval: value } : it)));

  const start = () => {
    store.replaceTasks(draftToTasks(items));
    store.showToast("Lista pronta. Bom começo!");
    router.push("/hoje");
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
