"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { MissionFrame } from "@/components/quest/shell/mission-frame";
import { buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { getMissionMeta } from "@/lib/quest/places";

import { STOP_BY_PLACE } from "./journey-model";
import { registerAllMissions } from "./register-all";
import { useQuestProgress } from "./use-journey";

/** Runs one mission inside the engine's mission frame, after every workstream's missions are registered. */
export function MissionRunner({ missionId }: { missionId: string }) {
  const router = useRouter();
  const { progress, settings, ready, update, updateSettings } = useQuestProgress();
  const [registered, setRegistered] = useState(false);

  useEffect(() => {
    let alive = true;
    registerAllMissions().then(() => alive && setRegistered(true));
    return () => {
      alive = false;
    };
  }, []);

  const meta = getMissionMeta(missionId);
  if (!meta) {
    return (
      <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-4 text-center">
        <h1 className="text-lg font-semibold">미션을 찾지 못했어요</h1>
        <p className="text-sm text-muted-foreground">없는 미션이에요. 여정 지도로 돌아가 주세요.</p>
        <Link href="/" className={buttonVariants({ size: "lg" })}>
          여정 지도로
        </Link>
      </main>
    );
  }
  if (!ready || !registered) {
    return (
      <main className="flex min-h-0 flex-1 items-center justify-center">
        <Spinner />
      </main>
    );
  }

  const back = () => router.push(STOP_BY_PLACE[meta.place].href);
  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <MissionFrame missionId={missionId} progress={progress} settings={settings} update={update} updateSettings={updateSettings} onExit={back} onDone={back} />
    </main>
  );
}
