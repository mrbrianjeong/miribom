import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { buildDummyResult } from "../fortune/dummy-result";
import { PENDING_TEXT } from "../fortune/pending-text";
import { FortuneVillage } from "./fortune-village";

vi.mock("@/app/fortune/premium-actions", () => ({ requestPremiumReading: vi.fn() }));

// The mini games are tested on their own (lib/game). Here each one is a stub with a win and a lose button.
function stubGame({ onFinish }: { onFinish: (won: boolean) => void }) {
  return (
    <div>
      <button onClick={() => onFinish(true)}>게임 성공</button>
      <button onClick={() => onFinish(false)}>게임 실패</button>
    </div>
  );
}
vi.mock("../game/flappy-game", () => ({ FlappyGame: stubGame }));
vi.mock("../game/catch-game", () => ({ CatchGame: stubGame }));
vi.mock("../game/whack-game", () => ({ WhackGame: stubGame }));
vi.mock("../game/stack-game", () => ({ StackGame: stubGame }));

// The castle hall is 3D too: one button per card and one to leave.
vi.mock("../game/castle-hall", () => ({
  CastleHall: ({ name, cards, onOpenCard, onExit }: { name: string; cards: { id: string; title: string }[]; onOpenCard: (id: string) => void; onExit: () => void }) => (
    <div>
      <h2>{name} 안</h2>
      {cards.map((c) => (
        <button key={c.id} onClick={() => onOpenCard(c.id)}>
          {c.title} 열기
        </button>
      ))}
      <button onClick={onExit}>들판으로</button>
    </div>
  ),
}));

// WebGL does not exist in jsdom. The 3D field is stubbed to one button per castle; the walking itself is tested in lib/game.
vi.mock("../game/world3d-view", async () => {
  const { CASTLES } = await import("@/lib/game/world3d");
  return {
    World3DView: ({ visited, onEnter }: { visited: ReadonlySet<string>; onEnter: (id: string) => void }) => (
      <div>
        {CASTLES.map((c) => (
          <button key={c.id} onClick={() => onEnter(c.id)}>
            {c.name} {visited.has(c.id) ? "(완료)" : "(안 가 봄)"}
          </button>
        ))}
      </div>
    ),
  };
});

import { PENDING_TEXT as ENGINE_PENDING_TEXT } from "@/lib/fortune/engine-adapter";

beforeEach(() => {
  window.localStorage.clear();
  window.matchMedia = ((query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
});
afterEach(cleanup);

const result = buildDummyResult();

/** Closes every open dialog (a card's game closes back into its castle). */
async function closeDialog() {
  while (screen.queryByRole("dialog")) {
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.getAllByRole("dialog").length).toBeLessThanOrEqual(1), { timeout: 100 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 30));
  }
}

/** Opens the castle, picks the card, starts its game and wins. Leaves the game dialog open. */
async function winCard(castleName: RegExp, cardName: RegExp) {
  fireEvent.click(building(castleName));
  fireEvent.click(await screen.findByRole("button", { name: cardName }));
  const game = await screen.findByRole("dialog");
  fireEvent.click(within(game).getByRole("button", { name: /게임 시작/ }));
  fireEvent.click(within(game).getByRole("button", { name: "게임 성공" }));
}

function building(name: RegExp) {
  return screen.getByRole("button", { name });
}

describe("FortuneVillage", () => {
  test("검수 전 문장 상수는 엔진 어댑터와 같다", () => {
    expect(PENDING_TEXT).toBe(ENGINE_PENDING_TEXT);
  });

  test("손님은 성에 들어가도 카드 대신 로그인 안내를 받는다", async () => {
    render(<FortuneVillage access="guest" />);

    fireEvent.click(building(/운명의 도서관 성/));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("link", { name: /로그인하고 시작하기/ })).toHaveAttribute("href", "/fortune");
    expect(within(dialog).queryByRole("button", { name: /도전/ })).not.toBeInTheDocument();
  });

  test("카드는 게임에 성공해야 받고, 받으면 진행률이 오르고 풀이와 근거를 페이지로 볼 수 있다", async () => {
    render(<FortuneVillage access="ready" result={result} />);

    expect(screen.getByText("0/10")).toBeInTheDocument();
    await winCard(/운명의 도서관 성/, /사주 원국/);

    const game = screen.getByRole("dialog");
    expect(within(game).getByText("카드를 받았어요! 🎉")).toBeInTheDocument();
    fireEvent.click(within(game).getByRole("button", { name: "카드 풀이 보기" }));
    expect(within(game).getAllByRole("columnheader", { name: "일주" }).length).toBeGreaterThan(0);

    fireEvent.click(within(game).getByRole("button", { name: /다음/ }));
    expect(within(game).getByText("일간 丙 (양화)")).toBeVisible();
    await closeDialog();
    expect(screen.getByText("1/10")).toBeInTheDocument();
  });

  test("게임에 져도 다시 도전할 수 있고, 세 번 지면 그냥 받기가 열려 풀이가 막히지 않는다", async () => {
    render(<FortuneVillage access="ready" result={result} />);
    fireEvent.click(building(/운명의 도서관 성/));
    fireEvent.click(await screen.findByRole("button", { name: /사주 원국/ }));
    const game = await screen.findByRole("dialog");
    fireEvent.click(within(game).getByRole("button", { name: /게임 시작/ }));

    for (let i = 0; i < 3; i += 1) {
      expect(within(game).queryByRole("button", { name: "그냥 받기" })).not.toBeInTheDocument();
      fireEvent.click(within(game).getByRole("button", { name: "게임 실패" }));
      fireEvent.click(within(game).getByRole("button", { name: "다시 도전" }));
    }
    fireEvent.click(within(game).getByRole("button", { name: "그냥 받기" }));
    expect(within(game).getByText("카드를 받았어요! 🎉")).toBeInTheDocument();
    await closeDialog();
    expect(screen.getByText("1/10")).toBeInTheDocument();
  });

  test("성의 카드를 모두 받으면 그 성이 완료로 표시된다", async () => {
    render(<FortuneVillage access="ready" result={result} />);

    expect(building(/운명의 도서관 성.*안 가 봄/)).toBeInTheDocument();
    await winCard(/운명의 도서관 성/, /사주 원국/);
    await closeDialog();
    expect(building(/운명의 도서관 성.*안 가 봄/)).toBeInTheDocument();
    await winCard(/운명의 도서관 성/, /보정 내역과 대운/);
    await closeDialog();
    expect(building(/운명의 도서관 성.*완료/)).toBeInTheDocument();
  });

  test("성에 들어가면 성 안이 열리고 나가면 들판으로 돌아온다", () => {
    render(<FortuneVillage access="ready" result={result} />);
    fireEvent.click(building(/운명의 도서관 성/));
    expect(screen.getByRole("heading", { name: /운명의 도서관 성 안/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "들판으로" }));
    expect(screen.queryByRole("heading", { name: /성 안/ })).not.toBeInTheDocument();
  });

  test("본인 결과의 진행은 이 브라우저에 남고 지인 결과는 남지 않는다", async () => {
    const { unmount } = render(<FortuneVillage access="ready" result={result} storageKey="self" />);
    await winCard(/행운의 시장 성/, /재물/);
    unmount();

    render(<FortuneVillage access="ready" result={result} storageKey="self" />);
    expect(await screen.findByText("1/10")).toBeInTheDocument();
    cleanup();

    render(<FortuneVillage access="ready" result={buildDummyResult({ subject: "acquaintance" })} storageKey={null} />);
    expect(screen.getByText("0/10")).toBeInTheDocument();
    expect(window.localStorage.getItem("miribom:village:v1")).not.toContain("acquaintance");
  });

  test("승인 전 문장은 원문 대신 공개 예정 안내로 보인다", async () => {
    const pending = buildDummyResult();
    pending.themes = pending.themes.map((t) => ({ ...t, paragraphs: [PENDING_TEXT] }));
    render(<FortuneVillage access="ready" result={pending} />);

    await winCard(/행운의 시장 성/, /재물/);
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "카드 풀이 보기" }));
    expect(within(dialog).getByText("준비된 풀이 문장이 없어요")).toBeInTheDocument();
    expect(within(dialog).queryByText(PENDING_TEXT)).not.toBeInTheDocument();
  });

  test("계산이 끝나면 카드를 하나도 안 받아도 내 사주 결과 보기 버튼이 있고, 누르면 원국 표가 보이고 마을로 돌아올 수 있다", () => {
    render(<FortuneVillage access="ready" result={result} />);

    fireEvent.click(screen.getByRole("button", { name: "내 사주 결과 보기" }));
    fireEvent.click(screen.getByRole("tab", { name: "원국" }));
    expect(screen.getByRole("heading", { level: 2, name: "사주 원국" })).toBeVisible();
    expect(screen.getAllByRole("columnheader", { name: "일주" }).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: /마을로/ }));
    expect(screen.getByRole("button", { name: "내 사주 결과 보기" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: /미리봄 마을/ })).toBeInTheDocument();
  });

  test("손님과 입력 전에는 내 사주 결과 보기 버튼이 없다", () => {
    const { unmount } = render(<FortuneVillage access="guest" />);
    expect(screen.queryByRole("button", { name: "내 사주 결과 보기" })).not.toBeInTheDocument();
    unmount();
    render(<FortuneVillage access="needs-input" />);
    expect(screen.queryByRole("button", { name: "내 사주 결과 보기" })).not.toBeInTheDocument();
  });

  test("승인 문장이 하나도 없어도 결과 목록에 원국 표와 근거 칩이 있다", () => {
    const pending = buildDummyResult();
    pending.annual.summary = PENDING_TEXT;
    pending.annual.findings = pending.annual.findings.map((f) => ({ ...f, text: PENDING_TEXT }));
    pending.themes = pending.themes.map((t) => ({ ...t, paragraphs: [PENDING_TEXT] }));
    pending.months = pending.months.map((m) => ({ ...m, text: PENDING_TEXT }));
    render(<FortuneVillage access="ready" result={pending} />);

    fireEvent.click(screen.getByRole("button", { name: "내 사주 결과 보기" }));
    fireEvent.click(screen.getByRole("tab", { name: "원국" }));
    expect(screen.getByRole("heading", { level: 2, name: "사주 원국" })).toBeVisible();
    expect(screen.queryByText(PENDING_TEXT)).not.toBeInTheDocument();
    expect(screen.getAllByText("준비된 풀이 문장이 없어요").length).toBeGreaterThan(0);
    const firstBasis = pending.annual.findings[0].basis;
    expect(screen.getAllByText(firstBasis).length).toBeGreaterThan(0);
    for (const t of pending.themes) for (const b of t.basis) expect(screen.getAllByText(b).length).toBeGreaterThan(0);
  });

  test("프리미엄 설정이 있으면 마을에서 프리미엄 풀이 버튼으로 결과의 프리미엄 페이지가 바로 열린다", () => {
    const premium = { source: { kind: "saved" as const }, credits: { granted: 10, used: 3, remaining: 7 } };
    render(<FortuneVillage access="ready" result={result} premium={premium} />);

    expect(screen.queryByRole("button", { name: "AI로 다시 풀어 보기" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /프리미엄 풀이/ }));

    expect(screen.getByRole("heading", { level: 2, name: "프리미엄 풀이" })).toBeVisible();
    expect(screen.getByText("바로 보는 캐릭터 풀이예요")).toBeVisible();
    expect(screen.getByRole("button", { name: "AI로 다시 풀어 보기" })).toBeEnabled();
    expect(screen.getByText("10회 중 7회")).toBeInTheDocument();
  });

  test("손님과 프리미엄 설정이 없는 화면에는 프리미엄 버튼이 없다", () => {
    render(<FortuneVillage access="guest" />);
    expect(screen.queryByRole("button", { name: /프리미엄 풀이/ })).not.toBeInTheDocument();
    cleanup();
    render(<FortuneVillage access="ready" result={result} />);
    expect(screen.queryByRole("button", { name: /프리미엄 풀이/ })).not.toBeInTheDocument();
  });
});
