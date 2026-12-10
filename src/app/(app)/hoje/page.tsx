"use client";

// Página de demonstração com dados locais, para ver as animações sem backend.
// Em produção: troque por Server Component que busca tasks/members via Supabase
// e passe onPersistLog={(task, doneAt) => registerTaskLog(supabase, task, { doneAt })}.

import { TodayScreen } from "@/components/today/today-screen";
import { DEMO_TZ, DEMO_USER, demoMembers, demoTasks } from "@/lib/mock";

export default function HojePage() {
  return (
    <TodayScreen
      initialTasks={demoTasks}
      members={demoMembers}
      currentUserId={DEMO_USER}
      timeZone={DEMO_TZ}
      householdName="Casa da Marina"
      streakDays={4}
    />
  );
}
