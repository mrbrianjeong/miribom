"use client";

import { useEffect, useState, type ComponentType } from "react";
import Link from "next/link";
import { ArrowLeftIcon, RotateCcwIcon, SparklesIcon } from "lucide-react";

import { useReducedMotion } from "@/components/game/use-reduced-motion";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { ActionSource, MissionDef, MissionProps } from "@/lib/quest/types";

import { canTakeAnyway, completeMission, hasCard, recordFailure, STOP_BY_PLACE } from "./journey-model";
import { tarotInfo } from "./tarot-info";
import { createKeyboardSource } from "./simple-input";
import { useMissions, useQuestProgress } from "./use-journey";
import { useQuestSettings } from "./use-quest-settings";

type Phase = "brief" | "playing" | "won" | "lost";

function Frame({ title, backHref, children }: { title: string; backHref: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-0 flex-1 flex-col items-center px-3 py-2 md:px-6 md:py-3">
      <div className="flex min-h-0 w-full max-w-3xl flex-1 flex-col gap-2">
        <header className="flex shrink-0 items-center gap-2">
          <Link href={backHref} className={buttonVariants({ variant: "ghost", size: "sm" }) + " h-9"} aria-label="나가기">
            <ArrowLeftIcon data-icon="inline-start" />
            나가기
          </Link>
          <h1 className="min-w-0 flex-1 truncate font-heading text-lg font-semibold">{title}</h1>
        </header>
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-village-panel ring-2 ring-village-gold/70">{children}</div>
      </div>
    </main>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center">{children}</div>;
}

/** Runs one mission: brief, play, then the award or a retry. A mission is a lazy-loaded component that fits this frame. */
export function MissionRunner({ missionId }: { missionId: string }) {
  const { loading, missions } = useMissions();
  const mission = missions.find((m) => m.id === missionId);
  const { progress, update } = useQuestProgress();
  const [phase, setPhase] = useState<Phase>("brief");
  const [run, setRun] = useState(0);
  const osReduced = useReducedMotion();
  const [settings] = useQuestSettings();
  const reducedMotion = osReduced || settings.reducedMotion;

  const backHref = mission ? STOP_BY_PLACE[mission.place].href : "/";

  if (loading) {
    return (
      <Frame title="불러오는 중" backHref="/">
        <Center>
          <Spinner />
        </Center>
      </Frame>
    );
  }
  if (!mission) {
    return (
      <Frame title="미션을 찾지 못했어요" backHref="/">
        <Center>
          <p className="text-sm text-muted-foreground">없는 미션이에요. 여정 지도로 돌아가 주세요.</p>
          <Link href="/" className={buttonVariants({ size: "lg" })}>
            여정 지도로
          </Link>
        </Center>
      </Frame>
    );
  }

  const failures = progress.failures[mission.id] ?? 0;
  const card = tarotInfo(mission.award);
  const owned = hasCard(progress, mission.award);

  const win = () => {
    update((p) => completeMission(p, mission, missions));
    setPhase("won");
  };
  const lose = () => {
    update((p) => recordFailure(p, mission.id));
    setPhase("lost");
  };

  return (
    <Frame title={mission.title} backHref={backHref}>
      {phase === "brief" && (
        <Center>
          <p className="text-base font-medium">{mission.brief}</p>
          <p className="text-xs text-muted-foreground">
            성공하면 <b>{card.ko}</b> 카드를 받아요.{owned && " (이미 가진 카드예요)"}
          </p>
          <Button size="lg" className="h-11 px-8 text-base" onClick={() => setPhase("playing")}>
            시작하기
          </Button>
        </Center>
      )}
      {phase === "playing" && (
        <MissionStage key={`${mission.id}:${run}`} mission={mission} failures={failures} reducedMotion={reducedMotion} easyMode={settings.easyMode} holdInsteadOfMash={settings.holdInsteadOfMash} onSuccess={win} onFail={lose} onExit={() => setPhase("brief")} />
      )}
      {phase === "won" && (
        <Center>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={card.src} alt={`${card.ko} 카드`} className="max-h-[55%] w-auto rounded-lg shadow-lg ring-2 ring-village-gold" />
          <p className="text-base font-semibold">{card.ko} 카드를 받았어요!</p>
          <NextButtons backHref={backHref} />
        </Center>
      )}
      {phase === "lost" && (
        <Center>
          <p className="text-base font-medium">아쉬워요. 다시 해 볼까요?</p>
          <p className="text-xs text-muted-foreground">실패 {failures}번{canTakeAnyway(progress, mission.id) ? " · 이제 그냥 받을 수도 있어요" : ""}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              size="lg"
              className="h-11"
              onClick={() => {
                setRun((n) => n + 1);
                setPhase("playing");
              }}
            >
              <RotateCcwIcon data-icon="inline-start" />
              다시 도전
            </Button>
            {canTakeAnyway(progress, mission.id) && (
              <Button size="lg" variant="outline" className="h-11" onClick={win}>
                <SparklesIcon data-icon="inline-start" />
                그냥 받기
              </Button>
            )}
          </div>
        </Center>
      )}
    </Frame>
  );
}

function NextButtons({ backHref }: { backHref: string }) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Link href={backHref} className={buttonVariants({ size: "lg" }) + " h-11"}>
        계속 가기
      </Link>
      <Link href="/" className={buttonVariants({ size: "lg", variant: "outline" }) + " h-11"}>
        여정 지도
      </Link>
    </div>
  );
}

/** Loads the mission component once, then runs it inside the frame. */
function MissionStage({ mission, failures, reducedMotion, easyMode, holdInsteadOfMash, onSuccess, onFail, onExit }: { mission: MissionDef; failures: number; reducedMotion: boolean; easyMode: boolean; holdInsteadOfMash: boolean; onSuccess: () => void; onFail: () => void; onExit: () => void }) {
  // Mounted only after "시작하기", so the browser is there.
  const [keyboard] = useState(() => createKeyboardSource(window));
  const input: ActionSource = keyboard.source;
  const [loaded, setLoaded] = useState<{ Component: ComponentType<MissionProps> } | "failed" | null>(null);

  useEffect(() => keyboard.dispose, [keyboard]);

  useEffect(() => {
    let alive = true;
    mission
      .load()
      .then((m) => alive && setLoaded({ Component: m.default }))
      .catch(() => alive && setLoaded("failed"));
    return () => {
      alive = false;
    };
  }, [mission]);

  if (loaded === "failed") {
    return (
      <Center>
        <p className="text-sm text-muted-foreground">미션을 불러오지 못했어요.</p>
        <Button variant="outline" onClick={onExit}>
          돌아가기
        </Button>
      </Center>
    );
  }
  if (!loaded) {
    return (
      <Center>
        <Spinner />
      </Center>
    );
  }
  const { Component } = loaded;
  const props: MissionProps = { award: mission.award, difficulty: easyMode || failures >= 2 ? "easy" : "normal", reducedMotion, failures, input, holdInsteadOfMash, onSuccess, onFail, onExit };
  return (
    <div className="min-h-0 flex-1">
      <Component {...props} />
    </div>
  );
}
