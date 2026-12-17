"use client";

import type { MissionProps } from "@/lib/quest/types";
import { MinecartMission } from "./minecart-mission";

export default function Mc2Mission(props: MissionProps) {
  return <MinecartMission {...props} track="MC2" />;
}
