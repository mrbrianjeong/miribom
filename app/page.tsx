import Link from "next/link";
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  ClockIcon,
  CompassIcon,
  HeartIcon,
  LayersIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const STEPS = [
  {
    icon: CalendarDaysIcon,
    title: "생년월일과 시간 입력",
    description: "양력·음력과 윤달, 태어난 시간(모르면 건너뛰기), 출생지를 알려 주세요.",
  },
  {
    icon: CompassIcon,
    title: "사주를 정확하게 계산",
    description: "당시 표준시와 서머타임, 출생지 경도까지 반영해 네 기둥을 세워요.",
  },
  {
    icon: SparklesIcon,
    title: "2027년 운세 확인",
    description: "세운 판정과 근거, 테마별 풀이, 12개월 흐름을 한 화면에서 읽어요.",
  },
];

const FEATURES = [
  {
    icon: HeartIcon,
    title: "연애·커리어·재물·관계·자기계발",
    description: "한 해의 흐름을 다섯 가지 테마로 나눠 읽기 쉽게 풀어 드려요.",
  },
  {
    icon: LayersIcon,
    title: "판정마다 근거를 함께",
    description: "어떤 글자와 어떤 글자가 만나서 나온 풀이인지 문장 옆에 보여 드려요.",
  },
  {
    icon: ClockIcon,
    title: "12개월 월운",
    description: "달은 절기가 들어오는 시각에 바뀌어요. 달마다 시작과 끝을 정확히 알려 드려요.",
  },
  {
    icon: ShieldCheckIcon,
    title: "지인 정보는 저장하지 않아요",
    description: "가족과 친구의 운세도 부담 없이 보세요. 화면을 떠나면 아무것도 남지 않아요.",
  },
];

const PREVIEW_PILLARS = [
  { label: "시주", stem: "甲", branch: "午" },
  { label: "일주", stem: "丙", branch: "午" },
  { label: "월주", stem: "甲", branch: "申" },
  { label: "연주", stem: "乙", branch: "亥" },
];

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <section className="border-b bg-muted/40">
        <div className="mx-auto grid w-full max-w-5xl items-center gap-10 px-4 py-14 md:grid-cols-[1.2fr_1fr] md:py-24">
          <div className="flex flex-col gap-6">
            <Badge variant="secondary" className="w-fit">
              2027 정미년 신년 운세 · 무료
            </Badge>
            <h1 className="font-heading text-4xl font-semibold tracking-tight text-balance md:text-5xl">
              올해의 나를 미리 만나는
              <br />
              신년 운세, 미리봄
            </h1>
            <p className="max-w-md text-base/relaxed text-muted-foreground">
              생년월일과 태어난 시간으로 사주를 세우고, 2027년의 흐름을 근거와 함께 풀어 드려요. 나뿐 아니라 가족과
              친구의 운세도 볼 수 있어요.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href="/fortune" className={buttonVariants({ size: "lg" }) + " h-10 px-5 text-sm"}>
                내 2027년 운세 보기
                <ArrowRightIcon data-icon="inline-end" />
              </Link>
              <span className="text-xs text-muted-foreground">로그인 후 바로 시작할 수 있어요</span>
            </div>
          </div>

          <Card aria-hidden className="w-full">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>사주 원국 미리보기</span>
                <span className="text-xs font-normal text-muted-foreground" lang="zh-Hant">
                  丁未年
                </span>
              </CardTitle>
              <CardDescription>예시 화면이에요</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <ul className="grid grid-cols-4 gap-2 text-center">
                {PREVIEW_PILLARS.map((pillar) => (
                  <li key={pillar.label} className="flex flex-col gap-1 rounded-md border px-1 py-3">
                    <span className="text-[0.625rem] text-muted-foreground">{pillar.label}</span>
                    <span className="text-2xl font-semibold leading-none" lang="zh-Hant">
                      {pillar.stem}
                    </span>
                    <span className="text-2xl font-semibold leading-none text-primary" lang="zh-Hant">
                      {pillar.branch}
                    </span>
                  </li>
                ))}
              </ul>
              <Separator />
              <p className="text-sm/relaxed">
                가까운 관계에서 마음이 맞는 순간이 자주 찾아올 수 있어요.
              </p>
              <Badge variant="outline" className="w-fit">
                일지 午 · 세운 未 육합
              </Badge>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mx-auto w-full max-w-5xl px-4 py-14 md:py-20">
        <div className="flex flex-col gap-2">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">이렇게 이용해요</h2>
          <p className="text-sm text-muted-foreground">입력부터 결과까지 1분이면 충분해요.</p>
        </div>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <Card className="h-full">
                <CardHeader>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      {index + 1}
                    </span>
                    <step.icon aria-hidden className="size-4" />
                  </div>
                  <CardTitle className="text-base">{step.title}</CardTitle>
                  <CardDescription>{step.description}</CardDescription>
                </CardHeader>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y bg-muted/40">
        <div className="mx-auto w-full max-w-5xl px-4 py-14 md:py-20">
          <div className="flex flex-col gap-2">
            <h2 className="font-heading text-2xl font-semibold tracking-tight">무엇을 알려 드리나요</h2>
            <p className="text-sm text-muted-foreground">정해진 문장의 나열이 아니라, 내 사주에서 나온 풀이예요.</p>
          </div>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {FEATURES.map((feature) => (
              <li key={feature.title}>
                <Card className="h-full bg-background">
                  <CardHeader>
                    <feature.icon aria-hidden className="size-5 text-primary" />
                    <CardTitle className="text-base">{feature.title}</CardTitle>
                    <CardDescription>{feature.description}</CardDescription>
                  </CardHeader>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-5xl flex-col items-center gap-5 px-4 py-14 text-center md:py-20">
        <h2 className="font-heading text-2xl font-semibold tracking-tight text-balance">
          2027년, 어떤 한 해가 기다리고 있을까요?
        </h2>
        <p className="text-sm text-muted-foreground">지금 바로 무료로 확인해 보세요.</p>
        <Link href="/fortune" className={buttonVariants({ size: "lg" }) + " h-10 px-5 text-sm"}>
          운세 보러 가기
          <ArrowRightIcon data-icon="inline-end" />
        </Link>
      </section>

      <footer className="mt-auto border-t">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-1 px-4 py-6 text-xs text-muted-foreground">
          <p className="font-medium text-foreground">재미로 보는 운세</p>
          <p>이 서비스의 풀이는 사주 규칙으로 만든 오락용 콘텐츠이며, 미래를 단정하거나 중요한 결정을 대신하지 않아요.</p>
        </div>
      </footer>
    </main>
  );
}
