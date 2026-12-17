"use client";

import dynamic from "next/dynamic";
import { useRef, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";

import { BUILDINGS, type BuildingId, SOMI } from "./village-data";
import { type BuildingStatus, VillageScene } from "./village-scene";

const Village3D = dynamic(() => import("./village-3d"), { ssr: false, loading: () => <StageSkeleton /> });

type VillageStageProps = {
  status: Record<BuildingId, BuildingStatus>;
  somiLine: string;
  hint: BuildingId | null;
  /** Building whose room is open (shows the room scene behind the dialog). */
  room: BuildingId | null;
  onSelect: (id: BuildingId) => void;
};

function StageSkeleton() {
  return (
    <div className="flex size-full items-center justify-center bg-[linear-gradient(to_bottom,var(--village-sky),var(--village-grass))] text-sm text-muted-foreground">
      마을을 불러오는 중이에요
    </div>
  );
}

let webglCache: boolean | undefined;
function webglSupported() {
  if (webglCache === undefined) {
    try {
      const c = document.createElement("canvas");
      webglCache = Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
    } catch {
      webglCache = false;
    }
  }
  return webglCache;
}
const noopSubscribe = () => () => {};

function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(prefers-reduced-motion: reduce)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/** The village as a 3D scene. Falls back to the flat map where WebGL is missing. */
export function VillageStage({ status, somiLine, hint, room, onSelect }: VillageStageProps) {
  const supported = useSyncExternalStore(noopSubscribe, webglSupported, () => false);
  const reducedMotion = useReducedMotion();
  const [goto, setGoto] = useState<{ id: BuildingId; nonce: number } | null>(null);
  const nonce = useRef(0);

  if (!supported) {
    return <VillageScene status={status} somiLine={somiLine} hint={hint} onSelect={onSelect} />;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 rounded-2xl bg-card p-2 pr-4 ring-1 ring-foreground/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={SOMI.src} alt={SOMI.alt} draggable={false} className="size-12 shrink-0" />
        <p aria-live="polite" className="text-sm/relaxed">
          <span className="mr-1.5 font-medium">{SOMI.name}</span>
          {somiLine}
        </p>
      </div>
      <div className="relative h-[62dvh] min-h-[380px] overflow-hidden rounded-3xl ring-1 ring-foreground/10 md:h-[560px]">
        <Village3D status={status} hint={hint} room={room} onEnter={onSelect} reducedMotion={reducedMotion} goto={goto} />
        <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-xs text-foreground/70 drop-shadow-[0_1px_0_rgba(255,255,255,0.9)]">
          바닥이나 건물을 누르면 걸어가요 · 방향키와 WASD도 돼요
        </p>
      </div>
      <nav aria-label="건물로 가기" className="flex flex-wrap gap-2">
        {BUILDINGS.map((b) => (
          <Button
            key={b.id}
            variant="outline"
            size="sm"
            onClick={() => {
              nonce.current += 1;
              setGoto({ id: b.id, nonce: nonce.current });
            }}
          >
            {b.name}
            {status[b.id].locked ? " (잠김)" : ""}
          </Button>
        ))}
      </nav>
    </div>
  );
}
