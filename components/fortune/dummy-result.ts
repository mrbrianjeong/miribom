// Dummy result used until the calculation engine is wired in.
// Static attributes (hangul, element, ten god, life stage, hidden stems) are
// derived from the knowledge base so the sample stays internally consistent.
// Sentences are placeholders, not approved content fragments.

import {
  BRANCH_INFO,
  ELEMENTS,
  type Branch,
  type Element,
  type GanZhi,
  type Stem,
  STEM_INFO,
  lifeStageOf,
  tenGodOf,
  tenGodOfBranch,
} from "@/lib/saju/knowledge/core";

import type {
  FortuneResult,
  FortuneSubject,
  LuckPillar,
  MonthlyFortune,
  NatalPillar,
  PillarPosition,
} from "./types";

function splitGanZhi(ganZhi: GanZhi): [Stem, Branch] {
  return [ganZhi[0] as Stem, ganZhi[1] as Branch];
}

function pillar(position: PillarPosition, ganZhi: GanZhi, dayStem: Stem): NatalPillar {
  const [stem, branch] = splitGanZhi(ganZhi);
  const s = STEM_INFO[stem];
  const b = BRANCH_INFO[branch];
  return {
    position,
    stem: {
      char: stem,
      hangul: s.hangul,
      element: s.element,
      yinYang: s.yinYang,
      tenGod: position === "일" ? "일간" : tenGodOf(dayStem, stem),
    },
    branch: {
      char: branch,
      hangul: b.hangul,
      element: b.element,
      yinYang: b.yinYang,
      tenGod: tenGodOfBranch(dayStem, branch),
    },
    hiddenStems: b.hiddenStems.map((h) => ({ ...h })),
    lifeStage: lifeStageOf(dayStem, branch),
  };
}

function countElements(pillars: NatalPillar[]): Record<Element, number> {
  const counts = Object.fromEntries(ELEMENTS.map((e) => [e, 0])) as Record<Element, number>;
  for (const p of pillars) {
    counts[p.stem.element] += 1;
    counts[p.branch.element] += 1;
  }
  return counts;
}

const DAY_STEM: Stem = "丙";

const MONTHS: { ganZhi: GanZhi; startsAt: string; text: string }[] = [
  { ganZhi: "壬寅", startsAt: "2027-02-04 11:46", text: "새로운 규칙이나 기준을 마주하기 쉬운 달이에요. 서두르기보다 흐름을 먼저 읽어 보세요." },
  { ganZhi: "癸卯", startsAt: "2027-03-06 05:39", text: "주변의 기대에 맞추려다 피곤해질 수 있어요. 해야 할 일을 작게 나눠 보세요." },
  { ganZhi: "甲辰", startsAt: "2027-04-05 10:17", text: "배우고 싶던 것을 시작하기 좋은 분위기예요. 기록을 남겨 두면 도움이 돼요." },
  { ganZhi: "乙巳", startsAt: "2027-05-06 03:25", text: "도움을 주고받는 일이 늘어날 수 있어요. 고마운 마음을 표현해 보세요." },
  { ganZhi: "丙午", startsAt: "2027-06-06 07:26", text: "에너지가 넘치는 만큼 말이 앞설 수 있어요. 한 박자 쉬고 답해 보세요." },
  { ganZhi: "丁未", startsAt: "2027-07-07 17:37", text: "가까운 사람과 경쟁하는 마음이 들 수 있어요. 함께 가는 방법을 찾아보세요." },
  { ganZhi: "戊申", startsAt: "2027-08-08 03:27", text: "아이디어를 꺼내 보이기 좋은 때예요. 완벽하지 않아도 먼저 공유해 보세요." },
  { ganZhi: "己酉", startsAt: "2027-09-08 06:28", text: "솔직한 표현이 오해를 부를 수 있어요. 부드러운 말투를 골라 보세요." },
  { ganZhi: "庚戌", startsAt: "2027-10-08 22:17", text: "돈이 들고 나는 흐름이 바빠질 수 있어요. 지출 계획을 미리 세워 보세요." },
  { ganZhi: "辛亥", startsAt: "2027-11-08 01:39", text: "차근차근 쌓아 온 것이 눈에 보이기 시작할 수 있어요." },
  { ganZhi: "壬子", startsAt: "2027-12-07 18:38", text: "책임이 늘어나는 느낌이 들 수 있어요. 쉬는 시간도 일정에 넣어 두세요." },
  { ganZhi: "癸丑", startsAt: "2028-01-06 05:55", text: "한 해를 정리하며 다음 계획을 세우기 좋은 달이에요." },
];
const NEXT_IPCHUN = "2028-02-04 17:31";

export type DummyOptions = {
  subject?: FortuneSubject;
  /** false → 시주 없이 세 기둥, 출생지 미입력(서울 기준). */
  hourKnown?: boolean;
};

export function buildDummyResult({ subject = "self", hourKnown = true }: DummyOptions = {}): FortuneResult {
  const allPillars = [
    pillar("시", "甲午", DAY_STEM),
    pillar("일", "丙午", DAY_STEM),
    pillar("월", "甲申", DAY_STEM),
    pillar("연", "乙亥", DAY_STEM),
  ];
  const pillars = hourKnown ? allPillars : allPillars.slice(1);

  const luckGanZhi: GanZhi[] = ["癸未", "壬午", "辛巳", "庚辰", "己卯", "戊寅", "丁丑", "丙子"];
  const luckPillars: LuckPillar[] = luckGanZhi.map((ganZhi, i) => {
    const [stem, branch] = splitGanZhi(ganZhi);
    return {
      startAge: 4 + i * 10,
      ganZhi,
      stemTenGod: tenGodOf(DAY_STEM, stem),
      branchTenGod: tenGodOfBranch(DAY_STEM, branch),
    };
  });

  const months: MonthlyFortune[] = MONTHS.map((m, i) => {
    const [stem, branch] = splitGanZhi(m.ganZhi);
    return {
      ganZhi: m.ganZhi,
      label: `${branch}월`,
      startsAt: m.startsAt,
      endsAt: MONTHS[i + 1]?.startsAt ?? NEXT_IPCHUN,
      tenGod: tenGodOf(DAY_STEM, stem),
      text: m.text,
    };
  });

  return {
    subject: { type: subject, name: subject === "self" ? "김미리" : "박봄" },
    natal: {
      pillars,
      hourKnown,
      elementCounts: countElements(pillars),
      relations: [
        { label: "申亥 해", basis: "월지 申 · 연지 亥" },
        ...(hourKnown ? [{ label: "午午 자형", basis: "일지 午 · 시지 午" }] : []),
      ],
      shinsal: [
        { label: "천을귀인", basis: "일간 丙 기준, 연지 亥" },
        { label: "역마", basis: "일지 午 기준, 월지 申" },
        { label: "양인", basis: hourKnown ? "일간 丙 기준, 일지·시지 午" : "일간 丙 기준, 일지 午" },
      ],
    },
    correction: hourKnown
      ? {
          inputDateTime: "1995-08-17 13:20",
          solarDate: "1995-08-17",
          regionLabel: "서울특별시",
          regionDefaulted: false,
          standardTime: "UTC+9:00",
          daylightSaving: null,
          longitudeMinutes: -32,
          correctedDateTime: "1995-08-17 12:48",
          ziHour: null,
          notices: [],
        }
      : {
          inputDateTime: null,
          solarDate: "1995-08-17",
          regionLabel: "서울특별시",
          regionDefaulted: true,
          standardTime: "UTC+9:00",
          daylightSaving: null,
          longitudeMinutes: null,
          correctedDateTime: null,
          ziHour: null,
          notices: [],
        },
    luck: {
      startAge: { years: 4, months: 6 },
      direction: "역행",
      pillars: luckPillars,
      currentIndex: 2,
    },
    annual: {
      year: 2027,
      ganZhi: "丁未",
      stemTenGod: tenGodOf(DAY_STEM, "丁"),
      branchTenGod: tenGodOfBranch(DAY_STEM, "未"),
      summary:
        "2027년은 나와 닮은 사람들과 어울리며 표현할 기회가 많아지는 해로 볼 수 있어요. 재미로 가볍게 참고해 주세요.",
      findings: [
        {
          id: "annual-stem",
          text: "주변 사람과 힘을 겨루거나 나누는 일이 늘어날 수 있어요.",
          basis: "일간 丙 · 세운 丁 겁재",
        },
        {
          id: "annual-branch",
          text: "생각을 말과 결과물로 드러내고 싶은 마음이 커질 수 있어요.",
          basis: "일간 丙 · 세운 未 상관",
        },
        {
          id: "day-branch-harmony",
          text: "가까운 관계에서 마음이 맞는 순간이 자주 찾아올 수 있어요.",
          basis: "일지 午 · 세운 未 육합",
        },
        ...(hourKnown
          ? [
              {
                id: "hour-branch-harmony",
                text: "새로 시작하는 일과 미래 계획에 힘이 실리는 흐름이에요.",
                basis: "시지 午 · 세운 未 육합",
              },
            ]
          : []),
      ],
    },
    themes: [
      {
        theme: "연애",
        paragraphs: [
          "마음이 통하는 사람을 만나면 자연스럽게 가까워질 수 있는 해예요. 다만 내 감정을 먼저 앞세우기보다 상대의 속도를 살펴보면 좋아요.",
        ],
        basis: ["일지 午 · 세운 未 육합"],
      },
      {
        theme: "커리어",
        paragraphs: [
          "아이디어를 밖으로 꺼내 보일 기회가 늘어날 수 있어요. 작은 결과물이라도 꾸준히 보여 주면 주변의 반응을 얻기 쉬워요.",
        ],
        basis: ["세운 지지 상관"],
      },
      {
        theme: "재물",
        paragraphs: [
          "함께하는 자리가 많아지는 만큼 나가는 돈도 늘 수 있어요. 모임 예산을 미리 정해 두면 마음이 편해요.",
        ],
        basis: ["세운 천간 겁재"],
      },
      {
        theme: "관계",
        paragraphs: [
          "비슷한 관심사를 가진 사람과 새로 연결될 수 있어요. 경쟁보다 협력의 방향을 고르면 관계가 오래 가요.",
        ],
        basis: ["세운 천간 겁재", "일지 午 · 세운 未 육합"],
      },
      {
        theme: "자기계발",
        paragraphs: [
          "표현하는 기술을 익히기 좋은 해예요. 글쓰기, 발표, 기록처럼 생각을 정리해 내보내는 연습이 잘 맞을 수 있어요.",
        ],
        basis: ["세운 지지 상관"],
      },
    ],
    months,
    zodiac: {
      branch: "亥",
      animal: BRANCH_INFO["亥"].zodiac,
      samjae: "날삼재",
      text: "2027년은 돼지띠의 날삼재에 해당해요. 삼재는 전해 오는 풍속일 뿐이니, 한 해를 정리하는 계기로 가볍게 받아들여 보세요.",
    },
  };
}
