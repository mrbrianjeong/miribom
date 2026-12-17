"use client";

import Link from "next/link";
import { ArrowRightIcon, CircleHelpIcon } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const STEPS = [
  { title: "생년월일 입력", description: "양력·음력, 태어난 시간(모르면 건너뛰기), 출생지를 알려 주세요." },
  { title: "결과 먼저 보기", description: "계산이 끝나면 사주 풀이를 바로 볼 수 있어요. 게임을 하지 않아도 돼요." },
  { title: "미니게임으로 카드 모으기", description: "마을 건물마다 가위바위보, 주사위, 사다리 같은 게임이 있어요. 성공하면 타로 카드를 받아요." },
];

/** Shown to visitors who have not entered a birth date yet: a button that opens the short how-to. */
export function HowItWorks() {
  return (
    <Dialog>
      <DialogTrigger render={<Button size="lg" variant="outline" className="h-11 flex-1 text-base" />}>
        <CircleHelpIcon data-icon="inline-start" />
        이렇게 즐겨요
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>이렇게 즐겨요</DialogTitle>
          <DialogDescription>지인·가족의 운세도 볼 수 있어요. 지인 정보는 저장하지 않아요.</DialogDescription>
        </DialogHeader>
        <ol className="flex flex-col gap-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
                {index + 1}
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">{step.title}</span>
                <span className="text-xs/relaxed text-muted-foreground">{step.description}</span>
              </span>
            </li>
          ))}
        </ol>
        <Link href="/fortune" className={buttonVariants({ size: "lg" }) + " w-full max-md:h-11"}>
          운세 보러 가기
          <ArrowRightIcon data-icon="inline-end" />
        </Link>
      </DialogContent>
    </Dialog>
  );
}
