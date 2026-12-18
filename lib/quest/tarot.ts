// 타로 대아르카나 22장의 뜻풀이(직접 쓴 원본 문장)와 오행 연결 규칙.
// 모든 문장은 가능성 표현으로 쓴다. 단정, 불행 고지, 금융·의료 판단은 쓰지 않는다
// (lib/saju/content의 FORBIDDEN_PATTERNS가 테스트에서 이 파일의 문장을 검사한다).

import { ELEMENTS, type Element, type Stem } from "@/lib/saju/knowledge/core";

import { TAROT_IDS, type TarotId } from "./types";

export type TarotCard = {
  id: TarotId;
  /** 대아르카나 번호. 바보가 0, 세계가 21이다. */
  no: number;
  ko: string;
  /** 부제. 카드 아래에 작게 붙이는 한 마디다. */
  epithet: string;
  /** 이 카드가 가장 가깝게 닿는 오행. 22장이 목4·화5·토4·금4·수5로 나뉜다. */
  element: Element;
  keywords: [string, string, string];
  /** 한 줄 풀이. */
  line: string;
  /** 정방향일 때 기운. */
  flow: string;
  /** 조심하면 좋은 점. */
  caution: string;
  /** 사주 오행과 이어지는 이유. */
  bond: string;
};

export const TAROT_CARDS: readonly TarotCard[] = [
  {
    id: "fool", no: 0, ko: "바보", epithet: "첫걸음의 카드", element: "목",
    keywords: ["시작", "호기심", "가벼운 발걸음"],
    line: "아직 지도에 없는 길로 첫걸음을 떼는 카드예요.",
    flow: "새로운 일에 마음이 가볍게 열리는 기운이에요. 몰랐던 것을 배우는 즐거움이 커질 수 있어요.",
    caution: "발밑을 한 번 살피면 더 멀리 갈 수 있어요. 준비물을 챙길 여유를 두세요.",
    bond: "봄 새싹이 땅을 밀고 나오듯 뻗는 목의 기운과 닮았어요.",
  },
  {
    id: "magician", no: 1, ko: "마법사", epithet: "재주를 꺼내는 카드", element: "화",
    keywords: ["재능", "표현", "실행"],
    line: "가진 도구를 한자리에 펼쳐 놓고 시작하는 카드예요.",
    flow: "생각을 말과 행동으로 옮기기 좋은 기운이에요. 작은 시도가 뜻밖의 모양으로 이어질 수 있어요.",
    caution: "보여 주는 데 마음이 쏠리면 속이 비어 보일 수 있어요. 한 가지를 끝까지 해 보세요.",
    bond: "불꽃이 한순간에 환해지듯 드러나는 화의 기운과 이어져요.",
  },
  {
    id: "high-priestess", no: 2, ko: "여사제", epithet: "고요한 직관의 카드", element: "수",
    keywords: ["직관", "비밀", "기다림"],
    line: "말하지 않은 것까지 조용히 듣는 카드예요.",
    flow: "겉으로 드러나지 않은 마음을 알아차리기 쉬운 기운이에요. 혼자 생각하는 시간이 답을 줄 수 있어요.",
    caution: "혼자 삼키기만 하면 오해가 쌓일 수 있어요. 느낀 점은 가볍게 물어서 확인해 보세요.",
    bond: "깊은 물처럼 속으로 스며드는 수의 기운과 어울려요.",
  },
  {
    id: "empress", no: 3, ko: "여황제", epithet: "풍요를 키우는 카드", element: "목",
    keywords: ["풍요", "돌봄", "결실"],
    line: "정성을 들인 것이 천천히 자라나는 카드예요.",
    flow: "먹고 쉬고 즐기며 에너지가 차오르는 기운이에요. 가꾼 관계나 일이 열매를 맺을 수 있어요.",
    caution: "너무 챙기다 보면 내 몫을 놓치기 쉬워요. 나에게도 같은 다정함을 나눠 주세요.",
    bond: "가지를 넓히며 열매를 키우는 목의 기운과 이어져요.",
  },
  {
    id: "emperor", no: 4, ko: "황제", epithet: "질서를 세우는 카드", element: "토",
    keywords: ["기준", "책임", "안정"],
    line: "흩어진 것들에 틀을 세워 주는 카드예요.",
    flow: "계획과 규칙이 힘이 되는 기운이에요. 믿음직한 틀 안에서 일이 단단하게 자리 잡을 수 있어요.",
    caution: "틀을 고집하면 새 의견이 들어갈 틈이 좁아져요. 한 칸쯤은 비워 두세요.",
    bond: "산처럼 묵직하게 받쳐 주는 토의 기운과 어울려요.",
  },
  {
    id: "hierophant", no: 5, ko: "교황", epithet: "배움을 전하는 카드", element: "토",
    keywords: ["전통", "스승", "약속"],
    line: "오래 이어진 지혜를 배우고 나누는 카드예요.",
    flow: "믿을 만한 선배나 방법에서 도움을 얻기 좋은 기운이에요. 약속과 절차가 마음을 편하게 해 줄 수 있어요.",
    caution: "정해진 길만 따르면 내 목소리가 작아질 수 있어요. 배운 것에 내 생각을 한 줄 보태 보세요.",
    bond: "땅이 씨앗을 품고 가르치듯 이어 주는 토의 기운과 닿아 있어요.",
  },
  {
    id: "lovers", no: 6, ko: "연인", epithet: "마음을 고르는 카드", element: "수",
    keywords: ["끌림", "선택", "교감"],
    line: "마음이 향하는 쪽을 솔직하게 마주하는 카드예요.",
    flow: "서로의 결이 맞닿으며 깊이 통하기 쉬운 기운이에요. 가치관에 맞는 선택이 마음을 가볍게 할 수 있어요.",
    caution: "분위기에 이끌려 서두르기 쉬워요. 나에게 맞는 속도인지 한 번 물어보세요.",
    bond: "물이 서로 섞이며 하나가 되듯 어우러지는 수의 기운과 어울려요.",
  },
  {
    id: "chariot", no: 7, ko: "전차", epithet: "앞으로 나아가는 카드", element: "화",
    keywords: ["추진", "의지", "승부"],
    line: "엇갈리는 마음을 한 방향으로 모아 달리는 카드예요.",
    flow: "목표가 분명할 때 힘이 확 붙는 기운이에요. 미뤄 둔 일을 밀고 나가기에 좋을 수 있어요.",
    caution: "속도가 붙을수록 곁에 있는 사람을 놓치기 쉬워요. 가끔은 속도를 줄여 보세요.",
    bond: "앞으로 뻗어 나가는 불길 같은 화의 기운과 이어져요.",
  },
  {
    id: "strength", no: 8, ko: "힘", epithet: "부드러운 용기의 카드", element: "목",
    keywords: ["용기", "인내", "다정함"],
    line: "힘으로 누르지 않고 마음으로 길들이는 카드예요.",
    flow: "차분한 끈기가 빛나는 기운이에요. 부드럽게 말하고 천천히 해 나갈수록 뜻이 통할 수 있어요.",
    caution: "참기만 하면 지칠 수 있어요. 힘든 날에는 도움을 청하는 것도 용기예요.",
    bond: "휘어도 꺾이지 않는 줄기처럼 버티는 목의 기운과 닮았어요.",
  },
  {
    id: "hermit", no: 9, ko: "은자", epithet: "등불을 든 카드", element: "금",
    keywords: ["성찰", "고요", "길잡이"],
    line: "작은 등불 하나로 내 길을 비춰 보는 카드예요.",
    flow: "조용히 생각을 정리하기 좋은 기운이에요. 혼자 있는 시간에서 방향이 또렷해질 수 있어요.",
    caution: "너무 오래 물러나 있으면 연락이 멀어질 수 있어요. 안부 한 줄은 남겨 두세요.",
    bond: "맑은 종소리처럼 군더더기를 덜어 내는 금의 기운과 어울려요.",
  },
  {
    id: "wheel", no: 10, ko: "운명의 수레바퀴", epithet: "흐름이 도는 카드", element: "금",
    keywords: ["순환", "전환점", "타이밍"],
    line: "돌고 도는 때의 바퀴를 가만히 올려다보는 카드예요.",
    flow: "분위기가 바뀌며 기회가 슬며시 굴러올 수 있는 기운이에요. 때를 읽는 눈이 도움이 될 수 있어요.",
    caution: "올라갈 때도 내려갈 때도 있는 게 바퀴예요. 한 번의 결과에 마음을 다 걸지 마세요.",
    bond: "톱니가 정확히 맞물려 도는 금의 기운과 이어져요.",
  },
  {
    id: "justice", no: 11, ko: "정의", epithet: "균형을 맞추는 카드", element: "금",
    keywords: ["균형", "공정", "결정"],
    line: "양쪽 이야기를 저울 위에 가만히 올려 보는 카드예요.",
    flow: "사실을 차분히 따져 보기 좋은 기운이에요. 약속이나 계약을 꼼꼼히 살필수록 마음이 놓일 수 있어요.",
    caution: "옳고 그름만 따지다 보면 마음이 가려질 수 있어요. 상대의 사정도 같이 들어 보세요.",
    bond: "날이 선 칼처럼 가르고 맞추는 금의 기운과 어울려요.",
  },
  {
    id: "hanged", no: 12, ko: "매달린 사람", epithet: "거꾸로 보는 카드", element: "수",
    keywords: ["멈춤", "관점", "내려놓기"],
    line: "잠시 멈춰 세상을 거꾸로 바라보는 카드예요.",
    flow: "서두르지 않을 때 새 시야가 열리는 기운이에요. 기다리는 동안 다른 길이 보일 수 있어요.",
    caution: "멈춤이 길어지면 지루해질 수 있어요. 기한을 하나 정해 두면 마음이 편해요.",
    bond: "고여서 깊어지는 물처럼 머무는 수의 기운과 닿아 있어요.",
  },
  {
    id: "death", no: 13, ko: "끝과 새 장", epithet: "새 페이지를 넘기는 카드", element: "금",
    keywords: ["정리", "전환", "새 장"],
    line: "다 쓴 장을 덮고 새 장을 펼치는 카드예요.",
    flow: "묵은 것을 정리하며 가벼워지는 기운이에요. 놓아 준 자리에 새 인연이나 계획이 들어올 수 있어요.",
    caution: "아쉬움이 남는 건 자연스러워요. 정리할 때는 소중한 것까지 같이 버리지 않게 살펴보세요.",
    bond: "가을바람이 잎을 떨구듯 거두어 가는 금의 기운과 이어져요.",
  },
  {
    id: "temperance", no: 14, ko: "절제", epithet: "물을 섞는 카드", element: "수",
    keywords: ["조화", "여유", "회복"],
    line: "두 잔의 물을 천천히 섞어 맞추는 카드예요.",
    flow: "일과 쉼이 알맞게 섞이는 기운이에요. 꾸준한 리듬을 만들면 마음이 한결 안정될 수 있어요.",
    caution: "정답 비율을 찾느라 시작이 늦어질 수 있어요. 일단 조금씩 따라 보세요.",
    bond: "어떤 그릇에도 맞춰 흐르는 수의 기운과 어울려요.",
  },
  {
    id: "devil", no: 15, ko: "얽힘", epithet: "끌림을 알아보는 카드", element: "토",
    keywords: ["끌림", "습관", "욕심"],
    line: "나를 붙드는 끌림의 정체를 가만히 들여다보는 카드예요.",
    flow: "갖고 싶은 것과 필요한 것을 구분하기 쉬운 기운이에요. 즐거움을 누리면서 선을 정하면 도움이 될 수 있어요.",
    caution: "편한 습관이 어느새 나를 묶을 수 있어요. 오늘 하나만 줄여 보는 것부터 시작해 보세요.",
    bond: "무겁게 눌러 앉히는 토의 기운이 가진 끌어당김과 닮았어요.",
  },
  {
    id: "tower", no: 16, ko: "무너지는 탑", epithet: "틀이 깨지는 카드", element: "화",
    keywords: ["깨달음", "변화", "해방"],
    line: "낡은 틀이 흔들리며 환한 하늘이 보이는 카드예요.",
    flow: "예상 밖의 소식이 시야를 넓혀 줄 수 있는 기운이에요. 흔들린 뒤에 더 단단한 자리를 찾을 수 있어요.",
    caution: "놀란 마음에 급히 움직이면 더 어수선해져요. 숨을 고르고 한 가지씩 살펴보세요.",
    bond: "번쩍이는 번개처럼 한 번에 밝히는 화의 기운과 이어져요.",
  },
  {
    id: "star", no: 17, ko: "별", epithet: "희망이 번지는 카드", element: "목",
    keywords: ["희망", "회복", "소망"],
    line: "맑은 밤하늘에서 작은 소망이 반짝이는 카드예요.",
    flow: "지친 마음이 천천히 풀리는 기운이에요. 오래 품은 바람을 꺼내 놓기에 좋을 수 있어요.",
    caution: "바라는 것을 너무 멀리 두면 오늘이 흐려져요. 오늘 할 수 있는 작은 걸음을 하나 정해 보세요.",
    bond: "별빛 아래 천천히 자라는 목의 기운과 어울려요.",
  },
  {
    id: "moon", no: 18, ko: "달", epithet: "흐릿한 길의 카드", element: "수",
    keywords: ["감정", "상상", "예민함"],
    line: "달빛에 모든 것이 조금 다르게 보이는 카드예요.",
    flow: "감수성이 깊어지고 상상력이 풍부해지는 기운이에요. 마음속 이야기를 글이나 그림으로 풀어 보면 좋을 수 있어요.",
    caution: "불안이 그림자를 키울 수 있어요. 확실하지 않은 것은 날이 밝은 뒤 다시 확인해 보세요.",
    bond: "밀물과 썰물처럼 오르내리는 수의 기운과 이어져요.",
  },
  {
    id: "sun", no: 19, ko: "태양", epithet: "환하게 웃는 카드", element: "화",
    keywords: ["활력", "기쁨", "인정"],
    line: "구름이 걷히고 따뜻한 빛이 쏟아지는 카드예요.",
    flow: "솔직하고 밝게 지낼수록 주변과 어울리기 쉬운 기운이에요. 노력한 일이 눈에 띄게 드러날 수 있어요.",
    caution: "빛이 강하면 그늘도 짙어 보여요. 쉬는 시간과 물 한 잔을 잊지 마세요.",
    bond: "한낮의 해처럼 환하게 퍼지는 화의 기운과 닮았어요.",
  },
  {
    id: "judgement", no: 20, ko: "심판", epithet: "부름에 답하는 카드", element: "화",
    keywords: ["각성", "재도전", "소명"],
    line: "멀리서 들려오는 나팔 소리에 귀를 여는 카드예요.",
    flow: "지난 일을 돌아보고 다시 일어서기 좋은 기운이에요. 미뤄 둔 마음의 부름에 답할 수 있어요.",
    caution: "과거를 너무 엄하게 판단하지 마세요. 배운 것만 챙겨 가도 충분해요.",
    bond: "어둠 속에서 다시 타오르는 불씨 같은 화의 기운과 이어져요.",
  },
  {
    id: "world", no: 21, ko: "세계", epithet: "한 바퀴를 마치는 카드", element: "토",
    keywords: ["완성", "통합", "새 여정"],
    line: "한 바퀴를 돌아 처음 자리로 돌아온 카드예요.",
    flow: "해 온 것이 하나로 이어지는 기운이에요. 마무리의 뿌듯함이 다음 여정의 힘이 될 수 있어요.",
    caution: "끝났다고 느끼는 순간이 가장 쉬어 가기 좋아요. 다음 걸음은 숨을 고른 뒤에 정해도 늦지 않아요.",
    bond: "모든 것을 품고 감싸 안는 대지의 토 기운과 어울려요.",
  },
];

export const TAROT_BY_ID: Record<TarotId, TarotCard> = Object.fromEntries(TAROT_CARDS.map((c) => [c.id, c])) as Record<TarotId, TarotCard>;

export function tarotCard(id: TarotId): TarotCard {
  return TAROT_BY_ID[id];
}

/** 같은 오행에 속한 카드들(번호순). 수호 카드를 고를 때 쓴다. */
export const CARDS_BY_ELEMENT: Record<Element, TarotId[]> = Object.fromEntries(
  ELEMENTS.map((e) => [e, TAROT_CARDS.filter((c) => c.element === e).map((c) => c.id)]),
) as Record<Element, TarotId[]>;

/**
 * 일간 10개마다 정한 수호 카드. 각 일간의 오행에 속한 카드이고, 같은 오행의 두 일간은 서로 다르다.
 * 일간의 성격(큰 나무, 꽃과 덩굴, 햇빛, 촛불, 산, 논밭, 쇠, 보석, 바다, 이슬)에서 가장 가까운 카드를 골랐다.
 */
export const GUARDIAN_OF_STEM: Record<Stem, TarotId> = {
  甲: "strength",
  乙: "empress",
  丙: "sun",
  丁: "magician",
  戊: "emperor",
  己: "world",
  庚: "justice",
  辛: "hermit",
  壬: "high-priestess",
  癸: "moon",
};

export function guardianOf(dayStem: Stem): TarotId {
  return GUARDIAN_OF_STEM[dayStem];
}

/** 카드 일람을 번호 순으로 정렬한 id 목록. TAROT_IDS와 같은 순서다. */
export const TAROT_ORDER: readonly TarotId[] = TAROT_IDS;

/** 오행 색(삽화 포인트와 배지). 밝은 라벤더 바탕에서 읽히는 부드러운 색이다. */
export const ELEMENT_TINT: Record<Element, { fill: string; deep: string }> = {
  목: { fill: "#a8dcc0", deep: "#4f9a78" },
  화: { fill: "#f6b3a0", deep: "#c8654d" },
  토: { fill: "#ecd292", deep: "#a98532" },
  금: { fill: "#dfe3ee", deep: "#7f88a6" },
  수: { fill: "#a8c6f2", deep: "#4f78bd" },
};
