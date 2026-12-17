// Stand-in until the destiny workstream lands (see quest-optional.mjs).
// The real module exports `DestinyAltar` (or a default component) with these props.
import type { ComponentType } from "react";

import type { FortuneResult } from "@/components/fortune/types";
import type { TarotId } from "@/lib/quest/types";

export type DestinyAltarProps = { result: FortuneResult; cards: TarotId[]; onClose?: () => void };

export const DestinyAltar: ComponentType<DestinyAltarProps> | null = null;
export default DestinyAltar;
