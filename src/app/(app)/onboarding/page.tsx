"use client";

import { HouseGate } from "@/components/house/house-gate";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";

export default function OnboardingPage() {
  return <HouseGate>{(house) => <OnboardingFlow house={house} />}</HouseGate>;
}
