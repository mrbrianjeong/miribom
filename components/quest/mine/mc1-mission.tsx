"use client";

import type { MissionProps } from "@/lib/quest/types";
import { MinecartMission, type ExtraMissionProps } from "./minecart-mission";

export default function Mc1Mission(props: MissionProps & ExtraMissionProps) {
  return <MinecartMission {...props} track="MC1" />;
}
