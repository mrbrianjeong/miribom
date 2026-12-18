"use client";

import type { MissionProps } from "@/lib/quest/types";
import { ClientOnly } from "./client-only";
import { FreezeMission } from "./freeze-mission";

/** M04B 빈 옥좌(4F 선택): 얼음 춤 규칙으로 더 긴 길을 걸어 옥좌에 앉는다. */
export default function ThroneMissionRoot(props: MissionProps) {
  return (
    <ClientOnly>
      <FreezeMission {...props} variant="throne" />
    </ClientOnly>
  );
}
