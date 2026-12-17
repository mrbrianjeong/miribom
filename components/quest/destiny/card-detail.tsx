"use client";

import { useState } from "react";

import { Pager } from "@/components/pager";
import { elementBondLine } from "@/lib/quest/destiny";
import { ELEMENT_TINT, tarotCard } from "@/lib/quest/tarot";
import type { TarotId } from "@/lib/quest/types";
import type { Element } from "@/lib/saju/knowledge/core";
import { cn } from "@/lib/utils";

import { TarotArt } from "./tarot-art";

type CardDetailProps = {
  id: TarotId;
  /** 있으면 카드 풀이 위에 보여 주는 내 사주의 근거 문장(칸의 위치와 문장). */
  slot?: { position: string; text: string };
  /** 내 일간 오행. 있으면 오행 연결 문장을 보여 준다. */
  dayElement?: Element;
  /** 카드 그림을 숨긴다. */
  art?: "normal" | "none";
  /** true면 칸의 위치 표시를 숨긴다(바깥에 이미 보일 때). */
  hidePosition?: boolean;
  /** true면 한 장씩 넘기는 풀이 대신 조심할 점 한 줄만 붙인다(좁은 자리용). */
  brief?: boolean;
  className?: string;
};

/** 카드 한 장의 뜻: 이름과 키워드, 한 줄 풀이, 그리고 기운·조심할 점·오행 연결을 한 장씩 넘겨 본다. */
export function CardDetail({ id, slot, dayElement, art = "normal", brief = false, hidePosition = false, className }: CardDetailProps) {
  const card = tarotCard(id);
  const tint = ELEMENT_TINT[card.element];
  const [page, setPage] = useState(0);
  const bond = dayElement ? `${card.bond} ${elementBondLine(id, dayElement)}` : card.bond;
  return (
    <div className={cn("flex min-h-0 flex-1 flex-col gap-2", className)}>
      <div className="flex shrink-0 items-start gap-3">
        {art === "normal" && (
          <div className="w-[5.5rem] shrink-0 sm:w-28">
            <TarotArt id={id} hideName />
          </div>
        )}
        <div className="flex min-w-0 flex-col gap-1">
          {slot && !hidePosition && <span className="w-fit rounded-full bg-village-plum px-2 py-0.5 text-xs font-medium text-white">{slot.position}</span>}
          <h3 className="font-heading text-base font-semibold leading-tight text-foreground">
            {card.ko} <span className="text-xs font-normal text-muted-foreground">· {card.epithet}</span>
          </h3>
          <ul className="flex flex-wrap gap-1" aria-label="키워드">
            {card.keywords.map((k) => (
              <li key={k} className="rounded-full px-2 py-0.5 text-[0.6875rem] font-medium text-foreground" style={{ background: tint.fill }}>
                {k}
              </li>
            ))}
          </ul>
          <p className="text-sm leading-snug text-foreground/90">{slot ? slot.text : card.line}</p>
        </div>
      </div>
      {brief ? (
        <p className="shrink-0 rounded-lg bg-village-panel-soft/80 px-3 py-2 text-xs leading-snug text-foreground/80 ring-1 ring-village-gold/40">
          <span className="font-semibold text-village-plum">조심할 점 </span>
          {card.caution}
        </p>
      ) : (
      <Pager
        label={`${card.ko} 풀이`}
        index={page}
        onIndexChange={setPage}
        pages={[
          { key: "flow", label: "정방향 기운", content: <Block title="정방향 기운" body={card.flow} /> },
          { key: "caution", label: "조심할 점", content: <Block title="조심할 점" body={card.caution} /> },
          { key: "bond", label: "오행 연결", content: <Block title={`${card.element}의 카드`} body={bond} /> },
        ]}
      />
      )}
    </div>
  );
}

function Block({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl bg-village-panel-soft/80 p-3 ring-1 ring-village-gold/40">
      <p className="mb-1 text-xs font-semibold text-village-plum">{title}</p>
      <p className="text-sm leading-relaxed text-foreground">{body}</p>
    </div>
  );
}
