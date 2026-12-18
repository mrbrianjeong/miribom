"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, FlameIcon, FootprintsIcon, Gamepad2Icon, ScrollTextIcon } from "lucide-react";

import { useMember } from "@/components/game/use-member";
import { World3DView } from "@/components/game/world3d-view";
import { buttonVariants } from "@/components/ui/button";
import { hasCard } from "@/lib/quest/progress";

import { useQuestProgress } from "./use-journey";

const NONE: ReadonlySet<string> = new Set();

/**
 * The village: the 3D field to walk around as one of the five guides. Walking into
 * a castle gate heads for the castle floors; the journey map is one tap away.
 */
export function VillageScreen() {
  const router = useRouter();
  const [member, setMember] = useMember();
  const { progress } = useQuestProgress();
  // The old five castles are now floors of one castle: every gate leads there.
  const visited = progress.cards.length === 0 ? NONE : new Set(["library", "market", "garden", "observatory", "palace"]);

  return (
    <main className="flex min-h-0 flex-1 flex-col items-center px-3 py-2 md:px-6 md:py-3">
      <div className="flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-2">
        <header className="flex shrink-0 items-center gap-2">
          <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" }) + " h-9"}>
            <ArrowLeftIcon data-icon="inline-start" />
            여정 지도
          </Link>
          <h1 className="font-heading text-lg font-semibold">미리봄 마을</h1>
          <Link href="/journey/play" className={buttonVariants({ variant: "outline", size: "sm" }) + " ml-auto h-9"}>
            <Gamepad2Icon data-icon="inline-start" />
            놀이터
          </Link>
          {/* 바보(fool) 카드는 마을의 선택 미션에서만 나온다. 받기 전까지 입구에 둔다. */}
          {!hasCard(progress, "fool") && (
            <Link href="/journey/mission/village-start" className={buttonVariants({ variant: "outline", size: "sm" }) + " h-9"}>
              <FlameIcon data-icon="inline-start" />
              출발의 등불
            </Link>
          )}
        </header>
        <div className="relative min-h-0 flex-1">
          <World3DView visited={visited} onEnter={() => router.push("/journey/place/castle")} member={member} onMemberChange={setMember} />
        </div>
        {/* 마을 입구: 풀이만 보든, 여정을 떠나든 고를 수 있다. */}
        <div className="flex shrink-0 gap-2">
          <Link href="/fortune/result" className={buttonVariants({ size: "lg", variant: "outline" }) + " h-11 flex-1 text-base font-semibold"}>
            <ScrollTextIcon data-icon="inline-start" />
            바로 풀이 보기
          </Link>
          <Link href="/journey/place/castle" className={buttonVariants({ size: "lg" }) + " h-11 flex-1 text-base font-semibold"}>
            <FootprintsIcon data-icon="inline-start" />
            여정 떠나기
          </Link>
        </div>
      </div>
    </main>
  );
}
