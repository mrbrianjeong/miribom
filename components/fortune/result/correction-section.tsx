import { Badge } from "@/components/ui/badge";

import type { TimeCorrection } from "../types";
import { ResultSection } from "./result-section";

function formatMinutes(minutes: number): string {
  if (minutes === 0) return "0분";
  return `${minutes > 0 ? "+" : "−"}${Math.abs(minutes)}분`;
}

export function CorrectionBody({ correction }: { correction: TimeCorrection }) {
  const rows: { term: string; value: React.ReactNode }[] = [
    { term: "입력한 시각", value: correction.inputDateTime ?? "시간 모름" },
    { term: "계산한 양력 날짜", value: correction.solarDate },
    {
      term: "출생지",
      value: correction.regionDefaulted ? "출생지 미입력, 서울 기준" : correction.regionLabel,
    },
    { term: "당시 표준시", value: correction.standardTime },
    { term: "서머타임", value: correction.daylightSaving ?? "해당 없음" },
    {
      term: "경도 보정",
      value: correction.longitudeMinutes === null ? "시간 모름이라 적용 안 함" : formatMinutes(correction.longitudeMinutes),
    },
    { term: "보정 후 시각", value: correction.correctedDateTime ?? "시간 모름" },
    { term: "자시 처리", value: correction.ziHour ?? "해당 없음" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        {rows.map((row) => (
          <div key={row.term} className="contents">
            <dt className="text-muted-foreground">{row.term}</dt>
            <dd className="min-w-0 break-keep">{row.value}</dd>
          </div>
        ))}
      </dl>
      {correction.notices.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {correction.notices.map((notice) => (
            <li key={notice}>
              <Badge variant="secondary">{notice}</Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function CorrectionSection({ correction }: { correction: TimeCorrection }) {
  return (
    <ResultSection
      id="correction"
      title="출생 시각 보정"
      description="당시 표준시와 서머타임, 출생지 경도를 반영해 실제 태양 기준 시각으로 바꿔 계산했어요."
    >
      <CorrectionBody correction={correction} />
    </ResultSection>
  );
}
