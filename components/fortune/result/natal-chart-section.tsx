import { InfoIcon } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress, ProgressLabel } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ELEMENTS } from "@/lib/saju/knowledge/core";

import type { NatalChart, NatalPillar } from "../types";
import { ResultSection, ResultSubheading } from "./result-section";
import { RuleHitList } from "./rule-hit-list";

type Row = { label: string; render: (p: NatalPillar) => React.ReactNode };

const ROWS: Row[] = [
  { label: "천간 십성", render: (p) => p.stem.tenGod },
  {
    label: "천간",
    render: (p) => (
      <span className="flex flex-col items-center gap-0.5">
        <span className="text-2xl font-semibold leading-none" lang="zh-Hant">
          {p.stem.char}
        </span>
        <span className="text-muted-foreground">
          {p.stem.hangul} · {p.stem.yinYang}
          {p.stem.element}
        </span>
      </span>
    ),
  },
  {
    label: "지지",
    render: (p) => (
      <span className="flex flex-col items-center gap-0.5">
        <span className="text-2xl font-semibold leading-none" lang="zh-Hant">
          {p.branch.char}
        </span>
        <span className="text-muted-foreground">
          {p.branch.hangul} · {p.branch.yinYang}
          {p.branch.element}
        </span>
      </span>
    ),
  },
  { label: "지지 십성", render: (p) => p.branch.tenGod },
  {
    label: "지장간",
    render: (p) => (
      <span className="flex flex-col items-center">
        {p.hiddenStems.map((h) => (
          <span key={h.role}>
            <span lang="zh-Hant">{h.stem}</span>
            <span className="text-muted-foreground"> {h.days}</span>
          </span>
        ))}
      </span>
    ),
  },
  { label: "십이운성", render: (p) => p.lifeStage },
];

/** The four pillars as a table. */
export function NatalTable({ natal }: { natal: NatalChart }) {
  return (
    <div className="flex flex-col gap-4">
      {!natal.hourKnown && (
        <Alert>
          <InfoIcon />
          <AlertDescription>태어난 시간을 몰라 시주 없이 세 기둥으로 풀이했어요.</AlertDescription>
        </Alert>
      )}

      <Table className="table-fixed text-center">
        <TableHeader>
          <TableRow>
            <TableHead className="w-16 text-left">
              <span className="sr-only">구분</span>
            </TableHead>
            {natal.pillars.map((p) => (
              <TableHead key={p.position} className="text-center">
                {p.position}주
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {ROWS.map((row, i) => (
            <TableRow key={`${row.label}-${i}`}>
              <TableHead scope="row" className="text-left text-muted-foreground">
                {row.label}
              </TableHead>
              {natal.pillars.map((p) => (
                <TableCell key={p.position} className="whitespace-normal">
                  {row.render(p)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** Element counts, relations and shinsal. */
export function NatalExtras({ natal }: { natal: NatalChart }) {
  const totalChars = natal.pillars.length * 2;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <ResultSubheading>오행 분포</ResultSubheading>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          {ELEMENTS.map((element) => {
            const count = natal.elementCounts[element];
            return (
              <li key={element}>
                <Progress value={(count / totalChars) * 100}>
                  <ProgressLabel>{element}</ProgressLabel>
                  <span className="ml-auto text-xs/relaxed text-muted-foreground tabular-nums">{count}개</span>
                </Progress>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-3">
          <ResultSubheading>합충형파해</ResultSubheading>
          <RuleHitList hits={natal.relations} emptyText="원국 안에서 눈에 띄는 합충형파해가 없어요." />
        </div>
        <div className="flex flex-col gap-3">
          <ResultSubheading>신살</ResultSubheading>
          <RuleHitList hits={natal.shinsal} emptyText="해당하는 신살이 없어요." />
        </div>
      </div>
    </div>
  );
}

export function NatalChartBody({ natal }: { natal: NatalChart }) {
  return (
    <div className="flex flex-col gap-6">
      <NatalTable natal={natal} />
      <NatalExtras natal={natal} />
    </div>
  );
}

export function NatalChartSection({ natal }: { natal: NatalChart }) {
  return (
    <ResultSection
      id="natal"
      title="사주 원국"
      description="태어난 연·월·일·시의 네 기둥이에요. 십성과 십이운성은 일간(일주의 천간)을 기준으로 봐요."
    >
      <NatalChartBody natal={natal} />
    </ResultSection>
  );
}
