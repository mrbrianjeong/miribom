import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { PremiumReadingResponse } from "@/lib/premium/service";

import { buildDummyResult } from "../fortune/dummy-result";
import { PENDING_TEXT } from "../fortune/pending-text";
import { PremiumPanel } from "./premium-panel";

// The panel imports the server action only as a default for `request`; tests always pass their own.
vi.mock("@/app/fortune/premium-actions", () => ({ requestPremiumReading: vi.fn() }));

afterEach(cleanup);

const source = { kind: "saved" } as const;
const result = buildDummyResult();
const ok: PremiumReadingResponse = {
  status: "ok",
  source: "ai",
  character: { id: "somi", name: "솜이" },
  remaining: 6,
  sections: [
    { id: "intro", lines: ["안녕하세요, AI가 새로 쓴 풀이예요."] },
    { id: "annual", lines: ["올해는 천천히 가요, 괜찮아요.", "작은 일부터 시작해 봐요."] },
  ],
};
const credits = { granted: 10, remaining: 7 };
const noop = () => undefined;
const askAi = () => screen.getByRole("button", { name: "AI로 다시 풀어 보기" });

describe("PremiumPanel", () => {
  test("남은 횟수를 '10회 중 N회'로 보여 준다", () => {
    render(<PremiumPanel source={source} credits={credits} onRemainingChange={noop} result={result} />);
    expect(screen.getByText("10회 중 7회")).toBeInTheDocument();
    expect(askAi()).toBeEnabled();
  });

  test("결과가 있으면 기다림 없이 바로 풀이가 보이고, 서버를 부르지 않는다", () => {
    const request = vi.fn();
    render(<PremiumPanel source={source} credits={credits} onRemainingChange={noop} result={result} request={request} />);
    expect(screen.getByText("바로 보는 캐릭터 풀이예요")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "사주 원국" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "2027년 흐름" })).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });

  test("승인된 문장이 없으면 풀이 자리에 검수 후 공개 안내만 보이고 AI 버튼은 막힌다", () => {
    const pending = buildDummyResult();
    pending.annual.summary = PENDING_TEXT;
    pending.annual.findings = pending.annual.findings.map((f) => ({ ...f, text: PENDING_TEXT }));
    pending.themes = pending.themes.map((t) => ({ ...t, paragraphs: [PENDING_TEXT] }));
    pending.months = pending.months.map((m) => ({ ...m, text: PENDING_TEXT }));
    pending.zodiac.text = PENDING_TEXT;
    render(<PremiumPanel source={source} credits={credits} onRemainingChange={noop} result={pending} />);
    expect(screen.getByText("풀이 문장은 검수 후 공개돼요")).toBeInTheDocument();
    expect(askAi()).toBeDisabled();
  });

  test("횟수가 0이어도 바로 보는 풀이는 보이고, AI 버튼만 막고 이유를 알려 준다", () => {
    const request = vi.fn();
    render(<PremiumPanel source={source} credits={{ granted: 10, remaining: 0 }} onRemainingChange={noop} result={result} request={request} />);
    expect(screen.getByText("바로 보는 캐릭터 풀이예요")).toBeInTheDocument();
    expect(askAi()).toBeDisabled();
    expect(screen.getByText(/프리미엄 횟수를 모두 썼어요/)).toBeInTheDocument();
    fireEvent.click(askAi());
    expect(request).not.toHaveBeenCalled();
  });

  test("AI 풀이를 누르면 바로 보는 풀이를 둔 채 로딩을 보이고, 끝나면 같은 자리에서 AI 풀이로 바뀐다", async () => {
    let resolve: (r: PremiumReadingResponse) => void = () => undefined;
    const request = vi.fn(() => new Promise<PremiumReadingResponse>((r) => (resolve = r)));
    const onRemainingChange = vi.fn();
    render(<PremiumPanel source={source} credits={credits} onRemainingChange={onRemainingChange} result={result} request={request} />);

    fireEvent.click(screen.getByRole("radio", { name: /원이/ }));
    fireEvent.click(askAi());
    expect(request).toHaveBeenCalledWith(source, "woni");
    expect(await screen.findByRole("status")).toHaveTextContent("AI 풀이를 새로 만들고 있어요");
    expect(screen.getByText("바로 보는 캐릭터 풀이예요")).toBeInTheDocument();

    resolve(ok);
    await waitFor(() => expect(screen.getByText("안녕하세요, AI가 새로 쓴 풀이예요.")).toBeInTheDocument());
    expect(screen.queryByText("바로 보는 캐릭터 풀이예요")).not.toBeInTheDocument();
    expect(onRemainingChange).toHaveBeenCalledWith(6);
    expect(screen.getByText("남은 횟수 6회")).toBeInTheDocument();
    expect(screen.getByText("AI가 만든 가상 낭독이에요")).toBeInTheDocument();
    expect(screen.getByText("작은 일부터 시작해 봐요.")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("실패해도 바로 보는 풀이는 그대로 있고, 차감되지 않았다는 안내와 다시 시도 버튼이 보인다", async () => {
    const request = vi.fn().mockResolvedValueOnce({ status: "unavailable" }).mockResolvedValueOnce(ok);
    render(<PremiumPanel source={source} credits={credits} onRemainingChange={noop} result={result} request={request} />);
    fireEvent.click(askAi());

    expect(await screen.findByText(/지금은 AI 풀이를 만들지 못했어요/)).toBeInTheDocument();
    expect(screen.getByText("횟수는 쓰지 않았어요")).toBeInTheDocument();
    expect(screen.getByText("바로 보는 캐릭터 풀이예요")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    await waitFor(() => expect(screen.getByText("남은 횟수 6회")).toBeInTheDocument());
  });

  test("서버가 소진을 알리면 AI 버튼이 막힌다", async () => {
    const onRemainingChange = vi.fn();
    const request = vi.fn().mockResolvedValue({ status: "exhausted" });
    render(<PremiumPanel source={source} credits={{ granted: 10, remaining: 1 }} onRemainingChange={onRemainingChange} result={result} request={request} />);
    fireEvent.click(askAi());
    await waitFor(() => expect(onRemainingChange).toHaveBeenCalledWith(0));
    expect(await screen.findByText(/프리미엄 횟수를 모두 썼어요/)).toBeInTheDocument();
  });

  test("프리미엄 풀이가 무엇이고 횟수와 개인정보를 어떻게 다루는지 설명한다", () => {
    render(<PremiumPanel source={source} credits={credits} onRemainingChange={noop} result={result} />);
    expect(screen.getByRole("heading", { name: "이렇게 읽어 줘요" })).toBeInTheDocument();
    expect(screen.getByText(/말투로 바로 보여 줘요. 새로운 운세를 만들지 않고/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "횟수는 이렇게 써요" })).toBeInTheDocument();
    expect(screen.getByText(/가입하면 10회를 받아요/)).toBeInTheDocument();
    expect(screen.getByText(/만들지 못하면 쓰지 않아요/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "개인정보는 보내지 않아요" })).toBeInTheDocument();
  });

  test("준비된 풀이가 돌아오면 준비된 풀이 고지를 보이고 횟수가 그대로라고 알려 준다", async () => {
    const request = vi.fn().mockResolvedValue({ ...ok, source: "prepared", remaining: 7 });
    render(<PremiumPanel source={source} credits={credits} onRemainingChange={noop} result={result} request={request} />);
    fireEvent.click(askAi());
    expect(await screen.findByText("준비된 풀이로 보여 드려요")).toBeInTheDocument();
    expect(screen.queryByText("AI가 만든 가상 낭독이에요")).not.toBeInTheDocument();
    expect(screen.getByText(/남은 횟수 7회/)).toBeInTheDocument();
  });

  test("마을 홈용 짧은 카드는 본문 없이 결과 화면으로 가는 버튼만 보인다", () => {
    const onOpen = vi.fn();
    render(<PremiumPanel source={source} credits={credits} onRemainingChange={noop} onOpen={onOpen} />);
    expect(screen.queryByRole("button", { name: "AI로 다시 풀어 보기" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /프리미엄 풀이 보기/ }));
    expect(onOpen).toHaveBeenCalled();
    expect(within(screen.getByRole("region", { name: "프리미엄 풀이" })).queryByRole("heading", { level: 3 })).not.toBeInTheDocument();
  });
});
