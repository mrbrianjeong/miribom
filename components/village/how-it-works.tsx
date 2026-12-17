import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const STEPS = [
  { title: "생년월일 입력", description: "양력·음력, 태어난 시간(모르면 건너뛰기), 출생지를 알려 주세요." },
  { title: "마을 한 바퀴", description: "건물마다 안내 친구가 올해의 운세 카드를 건네줘요." },
  { title: "카드 모으기", description: "카드를 뒤집어 근거를 확인하고, 수집 보상도 모아 보세요." },
];

/** Shown to visitors who have not entered a birth date yet. */
export function HowItWorks() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="font-heading text-base font-medium">이렇게 즐겨요</h2>
        </CardTitle>
        <CardDescription>지인·가족의 운세도 볼 수 있어요. 지인 정보는 저장하지 않아요.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ol className="grid gap-3 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex gap-3 sm:flex-col">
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
        <Link href="/fortune" className={buttonVariants({ size: "lg" }) + " w-full max-md:h-11 sm:w-fit"}>
          운세 보러 가기
          <ArrowRightIcon data-icon="inline-end" />
        </Link>
      </CardContent>
    </Card>
  );
}
