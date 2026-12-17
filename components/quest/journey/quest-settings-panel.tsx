"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { QuestSettings } from "@/lib/quest/types";

import { useQuestProgress } from "./use-journey";

const OPTIONS: { key: keyof QuestSettings; label: string; hint: string }[] = [
  { key: "easyMode", label: "쉬운 모드", hint: "미션이 처음부터 쉽게 시작해요." },
  { key: "reducedMotion", label: "움직임 줄이기", hint: "화려한 효과를 줄여요. 규칙은 그대로예요." },
  { key: "holdInsteadOfMash", label: "연타 대신 누르고 있기", hint: "연타하는 미션을 꾹 눌러서 할 수 있어요." },
  { key: "tiltEnabled", label: "기울기 사용", hint: "기기를 기울여 조작해요. 버튼으로도 항상 할 수 있어요." },
];

/** Game options of the journey, kept in this browser only. */
export function QuestSettingsPanel() {
  const { settings, ready, updateSettings: set } = useQuestProgress();
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-sm font-medium">여정 게임 옵션</legend>
      {OPTIONS.map((o) => (
        <div key={o.key} className="flex items-start gap-2">
          <Checkbox id={`quest-${o.key}`} checked={ready && settings[o.key]} onCheckedChange={(v) => set({ [o.key]: v === true })} className="mt-0.5" />
          <Label htmlFor={`quest-${o.key}`} className="flex flex-col items-start gap-0.5">
            <span>{o.label}</span>
            <span className="text-xs font-normal text-muted-foreground">{o.hint}</span>
          </Label>
        </div>
      ))}
    </fieldset>
  );
}
