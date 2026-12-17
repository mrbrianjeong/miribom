// 원국 신살, 월운 십성, 띠, 삼재, 테마 기본 문장.
// 키:
//   natal.shinsal.<신살>     원국에 있는 신살의 성향
//   monthly.tenGod.<십성>    월운 천간이 일간에게 오는 십성
//   zodiac.<지지>            띠(입춘 기준 연지)
//   samjae.<단계|none>       2027년 삼재 단계
//   theme.neutral.<테마>     해당 테마에 걸린 규칙이 없을 때의 기본 문장

import { draft, type Fragment } from "./fragment";

export const NATAL_SHINSAL_FRAGMENTS: Fragment[] = [
  draft("natal.shinsal.천을귀인", null, "타고난 귀인의 기운이 있어요. 어려운 순간마다 도와주는 사람이 곁에 나타나기 쉬운 사주입니다."),
  draft("natal.shinsal.문창귀인", null, "총명함과 글재주의 기운을 타고났어요. 배우고 정리하고 표현하는 일에서 빛나기 쉬워요."),
  draft("natal.shinsal.도화", "연애", "사람을 끄는 매력을 타고났어요. 어디서든 눈에 띄기 쉽고, 분위기를 밝게 만드는 힘이 있습니다."),
  draft("natal.shinsal.홍염", "연애", "은은하고 섬세한 매력을 타고났어요. 감성이 풍부해서 예술적인 감각이 돋보이기 쉬워요."),
  draft("natal.shinsal.역마", null, "움직일수록 기회가 열리는 기운을 타고났어요. 한곳에 머물기보다 새로운 곳을 다니며 넓어지는 사람입니다."),
  draft("natal.shinsal.화개", null, "깊이 파고드는 집중력과 예술적 감수성을 타고났어요. 혼자만의 시간에 오히려 에너지가 채워지는 사람이에요."),
  draft("natal.shinsal.양인", null, "강한 추진력과 결단력을 타고났어요. 한번 정한 일은 끝까지 밀고 가는 힘이 있습니다."),
  draft("natal.shinsal.백호", null, "에너지가 크고 강렬한 기운을 타고났어요. 그 힘을 운동이나 도전적인 목표에 쏟으면 큰 성취로 이어지기 쉬워요."),
  draft("natal.shinsal.괴강", null, "카리스마와 강한 리더십의 기운을 타고났어요. 남다른 주관으로 사람들을 이끄는 힘이 있습니다."),
  draft("natal.shinsal.공망", null, "비어 있는 자리가 있다는 뜻의 기운이에요. 욕심을 덜어 낼수록 오히려 마음이 자유로워지는 면이 있어요."),
  draft("natal.shinsal.원진", null, "가까운 사이에서 괜한 서운함이 생기기 쉬운 기운이에요. 마음을 말로 표현하는 습관이 관계를 편하게 만들어 줍니다."),
  draft("natal.shinsal.귀문", null, "예민하고 직관이 뛰어난 기운을 타고났어요. 남들이 놓치는 것을 알아채는 감각이 장점이 됩니다."),
];

export const MONTHLY_TEN_GOD_FRAGMENTS: Fragment[] = [
  draft("monthly.tenGod.비견", null, "내 페이스를 지키며 스스로 움직이기 좋은 달이에요."),
  draft("monthly.tenGod.겁재", null, "경쟁이 자극이 되는 달이에요. 지출은 조금 단단히 챙겨 두세요."),
  draft("monthly.tenGod.식신", null, "여유롭게 즐기며 재능을 펼치기 좋은 달이에요."),
  draft("monthly.tenGod.상관", null, "아이디어가 샘솟는 달이에요. 말은 한 번 더 다듬어서 꺼내 보세요."),
  draft("monthly.tenGod.편재", null, "활동 범위가 넓어지고 새로운 기회가 보이는 달이에요."),
  draft("monthly.tenGod.정재", null, "차근차근 쌓은 노력이 결실을 맺기 좋은 달이에요."),
  draft("monthly.tenGod.편관", null, "도전과 책임이 함께 오는 달이에요. 컨디션 관리에 신경 써 주세요."),
  draft("monthly.tenGod.정관", null, "인정받고 신뢰를 쌓기 좋은 달이에요."),
  draft("monthly.tenGod.편인", null, "혼자 생각을 정리하고 새로운 영감을 얻기 좋은 달이에요."),
  draft("monthly.tenGod.정인", null, "배우고 도움받기 좋은 달이에요. 감사 인사도 잊지 마세요."),
];

export const ZODIAC_FRAGMENTS: Fragment[] = [
  draft("zodiac.子", null, "쥐띠는 영리하고 눈치가 빨라요. 올해는 작은 기회도 놓치지 않는 감각이 빛을 발할 수 있어요."),
  draft("zodiac.丑", null, "소띠는 성실하고 묵직해요. 올해는 꾸준히 걸어온 길이 조금씩 보답으로 돌아오기 쉬운 해예요."),
  draft("zodiac.寅", null, "호랑이띠는 용감하고 시원시원해요. 올해는 망설이던 일에 첫발을 내딛기 좋은 흐름이에요."),
  draft("zodiac.卯", null, "토끼띠는 섬세하고 다정해요. 올해는 부드러운 소통으로 사람들의 마음을 얻기 쉬운 해예요."),
  draft("zodiac.辰", null, "용띠는 꿈이 크고 당당해요. 올해는 큰 그림을 현실로 옮길 계획을 세워 보기 좋아요."),
  draft("zodiac.巳", null, "뱀띠는 지혜롭고 신중해요. 올해는 깊이 생각한 끝에 내린 선택이 좋은 방향으로 이어지기 쉬워요."),
  draft("zodiac.午", null, "말띠는 활기차고 자유로워요. 올해는 새로운 곳으로 달려 나가며 에너지를 채우기 좋은 해예요."),
  draft("zodiac.未", null, "양띠는 온화하고 배려심이 깊어요. 올해는 내 해를 맞아 나를 돌아보고 단단히 다지기 좋은 시간이에요."),
  draft("zodiac.申", null, "원숭이띠는 재치 있고 다재다능해요. 올해는 다양한 시도 속에서 나에게 맞는 길을 찾기 쉬워요."),
  draft("zodiac.酉", null, "닭띠는 꼼꼼하고 부지런해요. 올해는 디테일을 챙기는 습관이 좋은 평가로 이어지기 쉬운 해예요."),
  draft("zodiac.戌", null, "개띠는 의리 있고 믿음직해요. 올해는 곁에 있는 사람들과의 신뢰가 큰 힘이 되어 줄 거예요."),
  draft("zodiac.亥", null, "돼지띠는 너그럽고 복스러워요. 올해는 여유로운 마음이 좋은 사람과 기회를 불러오기 쉬워요."),
];

export const SAMJAE_FRAGMENTS: Fragment[] = [
  draft("samjae.들삼재", null, "올해는 삼재가 시작되는 들삼재예요. 새로운 일을 벌이기보다 기반을 점검하며 차분히 준비하는 해로 삼아 보세요."),
  draft("samjae.눌삼재", null, "올해는 삼재의 한가운데인 눌삼재예요. 무리한 확장보다는 지금 가진 것을 지키며 꾸준히 가는 편이 좋아요."),
  draft("samjae.날삼재", null, "올해는 삼재가 끝나 가는 날삼재예요. 그동안의 긴장을 풀고 정리하면서, 다음 시작을 위한 준비를 해 보세요."),
  draft("samjae.none", null, "올해는 삼재에 해당하지 않아요. 마음 가는 일에 가볍게 도전해 보기 좋은 해예요."),
];

export const THEME_NEUTRAL_FRAGMENTS: Fragment[] = [
  draft("theme.neutral.연애", "연애", "연애운은 잔잔하게 흘러가는 해예요. 큰 변화보다 지금 곁에 있는 사람과의 작은 순간을 소중히 여기면 관계가 따뜻해집니다."),
  draft("theme.neutral.커리어", "커리어", "커리어는 지금의 자리에서 실력을 다지기 좋은 해예요. 눈앞의 일을 성실히 마무리하는 것이 다음 기회의 바탕이 됩니다."),
  draft("theme.neutral.재물", "재물", "재물운은 크게 출렁이지 않는 해예요. 지출 습관을 한 번 점검하고 작은 저축 목표를 세워 보세요."),
  draft("theme.neutral.관계", "관계", "인간관계는 편안하게 유지되는 해예요. 오래된 인연에게 안부를 전하는 것만으로도 관계가 한결 깊어집니다."),
  draft("theme.neutral.자기계발", "자기계발", "자기계발은 나만의 속도로 꾸준히 가기 좋은 해예요. 작은 습관 하나를 정해 1년 동안 지켜 보세요."),
];
