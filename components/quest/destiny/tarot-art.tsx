import Image from "next/image";

import { tarotCard } from "@/lib/quest/tarot";
import type { TarotId } from "@/lib/quest/types";
import { cn } from "@/lib/utils";

// 카드 그림은 data/MIRIBOM_2027_WebGame_Assets_v02의 타로 시트를 잘라 둔 public/game/tarot/*.webp를 쓴다
// (출처와 한계는 docs/game-assets.md). 번호와 영어 이름은 그림에 이미 들어 있다.
// 원본이 186x266이라 크게 키우면 흐려지므로 작은 크기로만 보여 준다.

const TAROT_BASE = "/game/tarot";
const W = 186;
const H = 266;
const FRAME = "block aspect-[186/266] h-auto w-full select-none rounded-[6%] drop-shadow-sm";

const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];

type TarotArtProps = {
  id: TarotId;
  className?: string;
  /** 이전 SVG 카드의 이름표 옵션. 그림에 이름이 들어 있어 지금은 쓰지 않지만 호출부를 그대로 둔다. */
  hideName?: boolean;
};

/** 카드 한 장. 부모가 폭을 정하면 높이는 따라온다. */
export function TarotArt({ id, className }: TarotArtProps) {
  const card = tarotCard(id);
  return (
    <Image
      src={`${TAROT_BASE}/major-${String(card.no).padStart(2, "0")}.webp`}
      width={W}
      height={H}
      alt={`${card.ko}, ${card.epithet}`}
      draggable={false}
      sizes="(min-width: 768px) 12rem, 30vw"
      className={cn(FRAME, className)}
    />
  );
}

/** 아직 만나지 못한 카드. 뒷면을 어둡게 가라앉히고 번호만 보여 준다. */
export function TarotSilhouette({ no, className }: { no: number; className?: string }) {
  return (
    <span role="img" aria-label="아직 만나지 못한 카드" className={cn("relative block aspect-[186/266] w-full overflow-hidden rounded-[6%]", className)}>
      <Image src={`${TAROT_BASE}/back.webp`} width={W} height={H} alt="" draggable={false} sizes="(min-width: 768px) 12rem, 30vw" className="size-full select-none object-cover brightness-[0.55] grayscale-[0.6]" />
      <span className="absolute inset-0 grid place-items-center text-3xl font-bold text-white/85 drop-shadow">?</span>
      <span className="absolute inset-x-0 top-[3%] mx-auto w-fit rounded-full bg-black/45 px-2 text-[0.625rem] font-bold text-white/90">{ROMAN[no]}</span>
    </span>
  );
}

/** 뒷면. */
export function TarotBack({ className }: { className?: string }) {
  return <Image src={`${TAROT_BASE}/back.webp`} width={W} height={H} alt="카드 뒷면" draggable={false} sizes="(min-width: 768px) 12rem, 30vw" className={cn(FRAME, className)} />;
}
