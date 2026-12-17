# 서비스 폰트

## Decisions

- 서비스의 기본 글꼴(본문과 제목)은 Pretendard입니다. Tailwind의 `font-sans`와 `font-heading`이 Pretendard를 가리킵니다.
- Pretendard는 npm `pretendard` 패키지의 가변 글꼴 동적 서브셋(`pretendardvariable-dynamic-subset.css`)으로 불러옵니다. 화면에 나온 글자가 속한 조각만 내려받습니다.
- Pretendard가 아직 로드되지 않았을 때는 각 OS의 한글 시스템 글꼴(Apple SD Gothic Neo, Noto Sans KR, Malgun Gothic 등)로 대체합니다.
- 고정폭 글꼴(`font-mono`)은 Geist Mono를 그대로 씁니다.
- 문서 언어는 `lang="ko"`입니다.

## Boundaries

- 띠 카드처럼 브랜드 표현이 핵심인 표면에서 제목용 장식 글꼴을 따로 쓰는 것은 막지 않습니다. 그때도 본문과 일반 UI는 Pretendard를 씁니다.

## Why

20–30대 한국 사용자 대상 서비스라 한글 가독성이 가장 중요합니다. Pretendard는 한글·라틴·숫자의 균형이 좋고 OFL-1.1이라 상업 서비스에 그대로 쓸 수 있습니다. 한글 가변 글꼴 전체 파일은 2MB 안팎이라 모바일 첫 화면에 부담이 되므로, unicode-range로 나뉜 동적 서브셋을 씁니다. `next/font/local`로 단일 파일을 불러오면 이 분할 이점을 잃어서 쓰지 않았습니다.

## Reconsider when

- `next/font`가 unicode-range 분할 글꼴을 직접 지원하게 될 때
- 글꼴 로딩이 모바일 첫 화면 성능 지표를 계속 떨어뜨린다는 측정 결과가 나올 때

## Still-rejected alternatives

- Inter·Geist 등 라틴 중심 글꼴 — 한글은 시스템 글꼴로 대체되어 OS마다 화면이 달라집니다.
- `next/font/local`로 PretendardVariable.woff2 단일 파일 로드 — 크기 보정은 자동으로 되지만 모든 사용자가 2MB 안팎을 내려받습니다.
- `next/font/google`의 Noto Sans KR — 쓸 수 있지만 서비스가 요구한 글꼴이 Pretendard입니다.
