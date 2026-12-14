"use client";

import { HouseGate } from "@/components/house/house-gate";
import { SettingsScreen } from "@/components/settings/settings-screen";

export default function ConfiguracoesPage() {
  return <HouseGate>{(house) => <SettingsScreen house={house} />}</HouseGate>;
}
