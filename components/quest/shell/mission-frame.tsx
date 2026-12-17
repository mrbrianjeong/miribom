"use client";

import {
  Component,
  createElement,
  use,
  Suspense,
  useCallback,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useActions } from "@/lib/quest/use-actions";
import { getMission } from "@/lib/quest/registry";
import { FLOOR_LABEL, PLACE_LABEL, TAROT_KO } from "@/lib/quest/places";
import { canSkip, completeMission, failuresOf, hasCard, recordFailure, skipMission } from "@/lib/quest/progress";
import type { MissionDef, MissionProps, QuestProgress, QuestSettings } from "@/lib/quest/types";
import { TAROT_IDS } from "@/lib/quest/types";
import { cn } from "@/lib/utils";

export type MissionFrameProps = {
  missionId: string;
  progress: QuestProgress;
  settings: QuestSettings;
  /** Functional update of the saved progress (from useQuestProgress). */
  update: (fn: (p: QuestProgress) => QuestProgress) => void;
  updateSettings: (patch: Partial<QuestSettings>) => void;
  /** Leave without a result (exit button, mission's own onExit). */
  onExit: () => void;
  /** After the player confirms a success or "just take it". */
  onDone: (result: "success" | "skipped") => void;
};

type Phase = "brief" | "playing" | "failed" | "success" | "skipped";

type Loaded = { default: ComponentType<MissionProps> };
const loadCache = new WeakMap<MissionDef["load"], Promise<Loaded>>();
function loadOnce(load: MissionDef["load"]): Promise<Loaded> {
  let p = loadCache.get(load);
  if (!p) {
    p = load();
    // A failed load should be retried next time instead of cached forever.
    p.catch(() => loadCache.delete(load));
    loadCache.set(load, p);
  }
  return p;
}

/** Suspends until the mission module is loaded, then renders it. */
function LazyMission({ load, ...props }: MissionProps & { load: MissionDef["load"] }) {
  const mod = use(loadOnce(load));
  return createElement(mod.default, props);
}

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
function useOsReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      if (typeof window.matchMedia !== "function") return () => {};
      const m = window.matchMedia(REDUCED_QUERY);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => (typeof window.matchMedia === "function" ? window.matchMedia(REDUCED_QUERY).matches : false),
    () => false,
  );
}

const noopSubscribe = () => () => {};
function useTiltAvailable(): boolean {
  return useSyncExternalStore(noopSubscribe, () => typeof DeviceOrientationEvent !== "undefined", () => false);
}

class LoadBoundary extends Component<{ onExit: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center">
        <p className="text-sm">미션을 불러오지 못했어요.</p>
        <Button onClick={this.props.onExit}>나가기</Button>
      </div>
    );
  }
}

function SettingToggle({ label, hint, on, onChange }: { label: string; hint: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <Button
      type="button"
      variant={on ? "default" : "outline"}
      size="sm"
      aria-pressed={on}
      title={hint}
      onClick={() => onChange(!on)}
    >
      {label}
    </Button>
  );
}

export function MissionFrame(props: MissionFrameProps) {
  const mission = getMission(props.missionId);
  if (!mission) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center">
        <p className="text-sm">알 수 없는 미션이에요.</p>
        <Button onClick={props.onExit}>나가기</Button>
      </div>
    );
  }
  return <Frame {...props} mission={mission} />;
}

function Frame({ mission, progress, settings, update, updateSettings, onExit, onDone }: MissionFrameProps & { mission: MissionDef }) {
  const [phase, setPhase] = useState<Phase>("brief");
  const [attempt, setAttempt] = useState(0);
  const phaseRef = useRef<Phase>("brief");
  const stageRef = useRef<HTMLDivElement>(null);
  const osReduced = useOsReducedMotion();
  const tiltAvailable = useTiltAvailable();

  const go = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  const playing = phase === "playing";
  const { source, buttonProps, tiltStatus, enableTilt, disableTilt } = useActions({
    enabled: playing,
    holdInsteadOfMash: settings.holdInsteadOfMash,
    stageRef,
  });

  const { id, award } = mission;

  // Stable callbacks: missions put these in effect deps.
  const onSuccess = useCallback(() => {
    if (phaseRef.current !== "playing") return;
    update((p) => completeMission(p, { id, award }));
    go("success");
  }, [update, go, id, award]);
  const onFail = useCallback(() => {
    if (phaseRef.current !== "playing") return;
    update((p) => recordFailure(p, id));
    go("failed");
  }, [update, go, id]);

  const failures = failuresOf(progress, mission.id);
  const reducedMotion = settings.reducedMotion || osReduced;
  const owned = hasCard(progress, mission.award);
  const controls = mission.controls ?? (["left", "right", "act"] as const);
  const place = mission.floor ? `${PLACE_LABEL[mission.place]} ${mission.floor}F ${FLOOR_LABEL[mission.floor]}` : PLACE_LABEL[mission.place];

  const missionProps: MissionProps = {
    award: mission.award,
    difficulty: settings.easyMode ? "easy" : "normal",
    reducedMotion,
    failures,
    onSuccess,
    onFail,
    onExit,
    input: source,
    holdInsteadOfMash: settings.holdInsteadOfMash,
  };

  const skippable = canSkip(progress, mission.id);
  const start = () => {
    setAttempt((a) => a + 1);
    go("playing");
  };

  const tiltOn = tiltStatus === "on";
  const arrow = "size-14 max-md:size-16 rounded-2xl text-lg select-none";

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-background">
      {/* HUD */}
      <header className="flex h-12 shrink-0 items-center gap-2 border-b px-2">
        <Button type="button" variant="ghost" size="icon" aria-label="나가기" onClick={onExit}>
          <X />
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium leading-tight">{mission.title}</p>
          <p className="truncate text-xs text-muted-foreground leading-tight">{place}</p>
        </div>
        <p className="shrink-0 text-xs text-muted-foreground tabular-nums" aria-label={`카드 ${progress.cards.length}장, 전체 ${TAROT_IDS.length}장`}>
          카드 {progress.cards.length}/{TAROT_IDS.length}
        </p>
      </header>

      {/* Stage */}
      <main ref={stageRef} className="relative min-h-0 flex-1 overflow-hidden">
        {playing ? (
          <LoadBoundary onExit={onExit}>
            <Suspense fallback={<div className="flex h-full items-center justify-center"><Spinner /></div>}>
              <div className="h-full w-full" key={attempt}>
                <LazyMission load={mission.load} {...missionProps} />
              </div>
            </Suspense>
          </LoadBoundary>
        ) : null}

        {phase === "brief" ? (
          <Overlay>
            <p className="text-base font-medium">{mission.title}</p>
            <p className="text-sm text-muted-foreground">{mission.brief}</p>
            {owned ? <p className="text-xs text-muted-foreground">이미 받은 카드예요. 다시 해 봐도 좋아요.</p> : null}
            <div className="flex flex-wrap justify-center gap-2">
              <SettingToggle label="쉬운 모드" hint="시간을 넉넉하게 하고 도움을 켜요" on={settings.easyMode} onChange={(v) => updateSettings({ easyMode: v })} />
              <SettingToggle label="움직임 줄이기" hint="흔들림과 반짝임을 줄여요" on={settings.reducedMotion} onChange={(v) => updateSettings({ reducedMotion: v })} />
              <SettingToggle label="연타 대신 누르고 있기" hint="연타 대신 꾹 눌러도 돼요" on={settings.holdInsteadOfMash} onChange={(v) => updateSettings({ holdInsteadOfMash: v })} />
            </div>
            <div className="flex gap-2">
              <Button autoFocus onClick={start}>시작</Button>
              <Button variant="outline" onClick={onExit}>나가기</Button>
            </div>
          </Overlay>
        ) : null}

        {phase === "failed" ? (
          <Overlay>
            <p className="text-base font-medium">아깝다! 한 번 더요!</p>
            <p className="text-xs text-muted-foreground">
              {skippable ? "충분히 애썼어요. 그냥 받아도 괜찮아요." : `${failures}번 해 봤어요. 해 볼수록 조금씩 쉬워져요.`}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <SettingToggle label="쉬운 모드" hint="시간을 넉넉하게 하고 도움을 켜요" on={settings.easyMode} onChange={(v) => updateSettings({ easyMode: v })} />
              <SettingToggle label="연타 대신 누르고 있기" hint="연타 대신 꾹 눌러도 돼요" on={settings.holdInsteadOfMash} onChange={(v) => updateSettings({ holdInsteadOfMash: v })} />
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button autoFocus onClick={start}>다시 하기</Button>
              {skippable ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    update((p) => skipMission(p, mission));
                    go("skipped");
                  }}
                >
                  그냥 받기
                </Button>
              ) : null}
              <Button variant="outline" onClick={onExit}>나가기</Button>
            </div>
          </Overlay>
        ) : null}

        {phase === "success" || phase === "skipped" ? (
          <Overlay>
            <p className="text-base font-medium">{TAROT_KO[mission.award]} 카드를 받았어요</p>
            <p className="text-xs text-muted-foreground">
              {phase === "skipped" ? "함께 가 봐요." : "잘했어요!"}
            </p>
            <Button autoFocus onClick={() => onDone(phase === "skipped" ? "skipped" : "success")}>계속</Button>
          </Overlay>
        ) : null}
      </main>

      {/* Controls */}
      <footer className="flex h-24 shrink-0 items-center justify-between gap-2 border-t px-3 pb-[env(safe-area-inset-bottom)] max-md:h-28">
        <div className="flex items-center gap-2">
          {controls.includes("left") ? (
            <Button type="button" variant="secondary" className={arrow} aria-label="왼쪽" disabled={!playing} {...buttonProps("left")}>
              <ChevronLeft className="size-6" />
            </Button>
          ) : null}
          {controls.includes("right") ? (
            <Button type="button" variant="secondary" className={arrow} aria-label="오른쪽" disabled={!playing} {...buttonProps("right")}>
              <ChevronRight className="size-6" />
            </Button>
          ) : null}
          {controls.includes("up") ? (
            <Button type="button" variant="secondary" className={arrow} aria-label="위" disabled={!playing} {...buttonProps("up")}>
              ↑
            </Button>
          ) : null}
          {controls.includes("down") ? (
            <Button type="button" variant="secondary" className={arrow} aria-label="아래" disabled={!playing} {...buttonProps("down")}>
              ↓
            </Button>
          ) : null}
        </div>
        <p className="hidden min-w-0 flex-1 truncate text-center text-xs text-muted-foreground md:block">
          ← → 이동 · Space/Enter 행동
        </p>
        <div className="flex items-center gap-2">
          {tiltAvailable && controls.includes("left") && controls.includes("right") ? (
            <Button
              type="button"
              variant={tiltOn ? "default" : "outline"}
              size="sm"
              aria-pressed={tiltOn}
              onClick={async () => {
                if (tiltOn) {
                  disableTilt();
                  updateSettings({ tiltEnabled: false });
                } else {
                  const r = await enableTilt();
                  updateSettings({ tiltEnabled: r === "on" });
                }
              }}
            >
              {tiltStatus === "denied" ? "기울기 안 됨" : "기울기"}
            </Button>
          ) : null}
          {controls.includes("act") ? (
            <Button
              type="button"
              className={cn("h-16 min-w-24 rounded-2xl px-6 text-base select-none max-md:h-20 max-md:min-w-28")}
              aria-label="행동"
              disabled={!playing}
              {...buttonProps("act")}
            >
              행동
            </Button>
          ) : null}
        </div>
      </footer>
    </div>
  );
}

function Overlay({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-background/90 p-4 text-center">
      {children}
    </div>
  );
}
