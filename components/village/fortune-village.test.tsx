import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { buildDummyResult } from "../fortune/dummy-result";
import { PENDING_TEXT } from "../fortune/pending-text";
import { FortuneVillage } from "./fortune-village";

vi.mock("@/app/fortune/premium-actions", () => ({ requestPremiumReading: vi.fn() }));

import { PENDING_TEXT as ENGINE_PENDING_TEXT } from "@/lib/fortune/engine-adapter";

beforeEach(() => {
  window.localStorage.clear();
  // The walk to a building is skipped under reduced motion, so the dialog opens at once.
  window.matchMedia = ((query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
});
afterEach(cleanup);

const result = buildDummyResult();

async function closeDialog() {
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
}

function building(name: RegExp) {
  return screen.getByRole("button", { name });
}

describe("FortuneVillage", () => {
  test("검수 전 문장 상수는 엔진 어댑터와 같다", () => {
    expect(PENDING_TEXT).toBe(ENGINE_PENDING_TEXT);
  });

  test("손님은 건물을 눌러도 카드 대신 로그인 안내를 받는다", async () => {
    render(<FortuneVillage access="guest" />);

    fireEvent.click(building(/운명의 도서관/));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("link", { name: /로그인하고 시작하기/ })).toHaveAttribute("href", "/fortune");
    expect(within(dialog).queryByRole("button", { name: "카드 받기" })).not.toBeInTheDocument();
  });

  test("카드를 받으면 진행률이 오르고, 뒤집으면 근거 칩이 보인다", async () => {
    render(<FortuneVillage access="ready" result={result} />);

    expect(screen.getByText("0/10")).toBeInTheDocument();
    fireEvent.click(building(/운명의 도서관/));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getAllByRole("button", { name: /카드 받기/ })).toHaveLength(2);

    fireEvent.click(within(dialog).getAllByRole("button", { name: /카드 받기/ })[0]);
    expect(within(dialog).getByRole("columnheader", { name: "일주" })).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "왜 이런 결과?" }));
    expect(within(dialog).getByText("일간 丙 (양화)")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "앞면 보기" }));
    expect(within(dialog).getByRole("columnheader", { name: "일주" })).toBeInTheDocument();
  });

  test("나의 집은 카드 3장을 모아야 열린다", async () => {
    render(<FortuneVillage access="ready" result={result} />);

    expect(building(/나의 집, 카드 3장을 모으면 열려요/)).toBeInTheDocument();
    fireEvent.click(building(/나의 집/));
    expect(await screen.findByText(/카드 3장 이상 모으면 열려요/)).toBeInTheDocument();
    await closeDialog();

    for (const name of [/운명의 도서관/, /행운의 상점/]) {
      fireEvent.click(building(name));
      const dialog = await screen.findByRole("dialog");
      for (const button of within(dialog).getAllByRole("button", { name: /카드 받기/ })) fireEvent.click(button);
      await closeDialog();
    }

    fireEvent.click(building(/나의 집, 종합 결과 · 기록, 카드 0\/2/));
    const home = await screen.findByRole("dialog");
    expect(within(home).getAllByRole("button", { name: /카드 받기/ })).toHaveLength(2);
    expect(within(home).getByRole("button", { name: /전체 결과 한 번에 보기/ })).toBeInTheDocument();
  });

  test("본인 결과의 진행은 이 브라우저에 남고 지인 결과는 남지 않는다", async () => {
    const { unmount } = render(<FortuneVillage access="ready" result={result} storageKey="self" />);
    fireEvent.click(building(/행운의 상점/));
    fireEvent.click(within(await screen.findByRole("dialog")).getAllByRole("button", { name: /카드 받기/ })[0]);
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

    fireEvent.click(building(/행운의 상점/));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getAllByRole("button", { name: /카드 받기/ })[0]);
    expect(within(dialog).getByText("풀이 문장은 검수 후 공개돼요")).toBeInTheDocument();
    expect(within(dialog).queryByText(PENDING_TEXT)).not.toBeInTheDocument();
  });

  test("전체 결과 보기로 바꾸면 기존 결과 화면이 나오고 마을로 돌아올 수 있다", async () => {
    render(<FortuneVillage access="ready" result={result} />);
    for (const name of [/운명의 도서관/, /행운의 상점/]) {
      fireEvent.click(building(name));
      const dialog = await screen.findByRole("dialog");
      for (const button of within(dialog).getAllByRole("button", { name: /카드 받기/ })) fireEvent.click(button);
      await closeDialog();
    }
    fireEvent.click(building(/나의 집/));
    fireEvent.click(await screen.findByRole("button", { name: /전체 결과 한 번에 보기/ }));

    expect(await screen.findByRole("heading", { level: 2, name: "사주 원국" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "마을로 돌아가기" }));
    expect(screen.getByRole("heading", { level: 1, name: /미리봄 마을/ })).toBeInTheDocument();
  });

  test("계산이 끝나면 카드를 하나도 안 받아도 내 사주 결과 보기 버튼이 있고, 누르면 원국 표가 보인다", async () => {
    render(<FortuneVillage access="ready" result={result} />);

    fireEvent.click(screen.getByRole("button", { name: "내 사주 결과 보기" }));
    expect(await screen.findByRole("heading", { level: 2, name: "사주 원국" })).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader", { name: "일주" }).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "마을로 돌아가기" }));
    expect(screen.getByRole("button", { name: "내 사주 결과 보기" })).toBeInTheDocument();
  });

  test("손님과 입력 전에는 내 사주 결과 보기 버튼이 없다", () => {
    const { unmount } = render(<FortuneVillage access="guest" />);
    expect(screen.queryByRole("button", { name: "내 사주 결과 보기" })).not.toBeInTheDocument();
    unmount();
    render(<FortuneVillage access="needs-input" />);
    expect(screen.queryByRole("button", { name: "내 사주 결과 보기" })).not.toBeInTheDocument();
  });

  test("승인 문장이 하나도 없어도 결과 목록에 원국 표와 근거 칩이 보인다", async () => {
    const pending = buildDummyResult();
    pending.annual.summary = PENDING_TEXT;
    pending.annual.findings = pending.annual.findings.map((f) => ({ ...f, text: PENDING_TEXT }));
    pending.themes = pending.themes.map((t) => ({ ...t, paragraphs: [PENDING_TEXT] }));
    pending.months = pending.months.map((m) => ({ ...m, text: PENDING_TEXT }));
    render(<FortuneVillage access="ready" result={pending} />);

    fireEvent.click(screen.getByRole("button", { name: "내 사주 결과 보기" }));
    expect(await screen.findByRole("heading", { level: 2, name: "사주 원국" })).toBeInTheDocument();
    expect(screen.queryByText(PENDING_TEXT)).not.toBeInTheDocument();
    expect(screen.getAllByText("풀이 문장은 검수 후 공개돼요").length).toBeGreaterThan(0);
    const firstBasis = pending.annual.findings[0].basis;
    expect(screen.getAllByText(firstBasis).length).toBeGreaterThan(0);
    for (const t of pending.themes) for (const b of t.basis) expect(screen.getAllByText(b).length).toBeGreaterThan(0);
  });

  test("프리미엄 설정이 있으면 마을에는 짧은 카드가, 결과 화면에는 일반 풀이 바로 뒤에 프리미엄 풀이가 이어진다", async () => {
    const premium = { source: { kind: "saved" as const }, credits: { granted: 10, used: 3, remaining: 7 } };
    render(<FortuneVillage access="ready" result={result} premium={premium} />);

    expect(screen.queryByRole("button", { name: "AI로 다시 풀어 보기" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /프리미엄 풀이 보기/ }));

    // The free sections come first, then the premium reading, all on one screen.
    const zodiac = await screen.findByRole("heading", { level: 2, name: /띠/ });
    const premiumTitle = screen.getByRole("heading", { level: 2, name: "프리미엄 풀이" });
    expect(zodiac.compareDocumentPosition(premiumTitle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "사주 원국" })).toBeInTheDocument();
    expect(screen.getByText("바로 보는 캐릭터 풀이예요")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "AI로 다시 풀어 보기" })).toBeEnabled();
    expect(screen.getByText("10회 중 7회")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("손님과 프리미엄 설정이 없는 화면에는 프리미엄 버튼이 없다", () => {
    render(<FortuneVillage access="guest" />);
    expect(screen.queryByRole("button", { name: "프리미엄 풀이 보기" })).not.toBeInTheDocument();
    cleanup();
    render(<FortuneVillage access="ready" result={result} />);
    expect(screen.queryByRole("button", { name: "프리미엄 풀이 보기" })).not.toBeInTheDocument();
  });
});
