import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { PremiumReadingResponse } from "@/lib/premium/service";

import { PremiumPanel } from "./premium-panel";

// The panel imports the server action only as a default for `request`; tests always pass their own.
vi.mock("@/app/fortune/premium-actions", () => ({ requestPremiumReading: vi.fn() }));

afterEach(cleanup);

const source = { kind: "saved" } as const;
const ok: PremiumReadingResponse = {
  status: "ok",
  source: "ai",
  character: { id: "somi", name: "솜이" },
  remaining: 6,
  sections: [
    { id: "intro", lines: ["안녕하세요, 지금부터 읽어 드릴게요."] },
    { id: "annual", lines: ["올해는 천천히 가요, 괜찮아요.", "작은 일부터 시작해 봐요."] },
  ],
};

describe("PremiumPanel", () => {
  test("남은 횟수를 '10회 중 N회'로 보여 준다", () => {
    render(<PremiumPanel source={source} credits={{ granted: 10, remaining: 7 }} onRemainingChange={() => undefined} />);
    expect(screen.getByText("10회 중 7회")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "프리미엄 풀이 듣기" })).toBeEnabled();
  });

  test("횟수가 0이면 버튼을 막고 이유를 알려 준다", () => {
    const request = vi.fn();
    render(<PremiumPanel source={source} credits={{ granted: 10, remaining: 0 }} onRemainingChange={() => undefined} request={request} />);
    const button = screen.getByRole("button", { name: "프리미엄 풀이 듣기" });
    expect(button).toBeDisabled();
    expect(screen.getByText(/프리미엄 횟수를 모두 썼어요/)).toBeInTheDocument();
    fireEvent.click(button);
    expect(request).not.toHaveBeenCalled();
  });

  test("누르면 로딩을 보이고, 낭독을 한 대사씩 넘기며, 남은 횟수를 갱신한다", async () => {
    let resolve: (r: PremiumReadingResponse) => void = () => undefined;
    const request = vi.fn(() => new Promise<PremiumReadingResponse>((r) => (resolve = r)));
    const onRemainingChange = vi.fn();
    render(<PremiumPanel source={source} credits={{ granted: 10, remaining: 7 }} onRemainingChange={onRemainingChange} request={request} />);

    fireEvent.click(screen.getByRole("radio", { name: /원이/ }));
    fireEvent.click(screen.getByRole("button", { name: "프리미엄 풀이 듣기" }));
    expect(request).toHaveBeenCalledWith(source, "woni");
    expect(await screen.findByRole("status")).toHaveTextContent("풀이를 차근차근 펼치고 있어요");

    resolve(ok);
    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(within(dialog).getByText("안녕하세요, 지금부터 읽어 드릴게요.")).toBeInTheDocument());
    expect(onRemainingChange).toHaveBeenCalledWith(6);
    expect(within(dialog).getByText("남은 횟수 6회")).toBeInTheDocument();
    expect(within(dialog).getByText("AI가 만든 가상 낭독이에요")).toBeInTheDocument();
    expect(within(dialog).getByText("실제 인물의 말이 아니에요.")).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: /다음/ }));
    expect(within(dialog).getByText("올해는 천천히 가요, 괜찮아요.")).toBeInTheDocument();
    expect(within(dialog).getByText("2 / 3")).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: /전체 보기/ }));
    expect(within(dialog).getByText("작은 일부터 시작해 봐요.")).toBeInTheDocument();
    expect(within(dialog).getByText(/오락용 풀이예요/)).toBeInTheDocument();
  });

  test("실패하면 차감되지 않았다는 안내와 다시 시도 버튼을 보여 준다", async () => {
    const request = vi.fn().mockResolvedValueOnce({ status: "unavailable" }).mockResolvedValueOnce(ok);
    render(<PremiumPanel source={source} credits={{ granted: 10, remaining: 7 }} onRemainingChange={() => undefined} request={request} />);
    fireEvent.click(screen.getByRole("button", { name: "프리미엄 풀이 듣기" }));

    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText(/지금은 풀이를 읽어 드리지 못했어요/)).toBeInTheDocument();
    expect(within(dialog).getByText("횟수는 쓰지 않았어요")).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "다시 시도" }));
    await waitFor(() => expect(within(screen.getByRole("dialog")).getByText("남은 횟수 6회")).toBeInTheDocument());
  });

  test("서버가 소진을 알리면 버튼이 막힌다", async () => {
    const onRemainingChange = vi.fn();
    const request = vi.fn().mockResolvedValue({ status: "exhausted" });
    render(<PremiumPanel source={source} credits={{ granted: 10, remaining: 1 }} onRemainingChange={onRemainingChange} request={request} />);
    fireEvent.click(screen.getByRole("button", { name: "프리미엄 풀이 듣기" }));
    expect(await screen.findByText(/프리미엄 횟수를 모두 썼어요/)).toBeInTheDocument();
    expect(onRemainingChange).toHaveBeenCalledWith(0);
  });

  test("읽을 문장이 없을 때는 오류가 아니라 차분한 안내로 보여 준다", async () => {
    const request = vi.fn().mockResolvedValue({ status: "no-content" });
    render(<PremiumPanel source={source} credits={{ granted: 10, remaining: 7 }} onRemainingChange={() => undefined} request={request} />);
    fireEvent.click(screen.getByRole("button", { name: "프리미엄 풀이 듣기" }));
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText(/아직 읽어 드릴 풀이가 준비되지 않았어요/)).toBeInTheDocument();
    expect(within(dialog).getByText("횟수는 쓰지 않았어요")).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "다시 시도" })).not.toBeInTheDocument();
  });

  test("프리미엄 풀이가 무엇이고 횟수와 개인정보를 어떻게 다루는지 설명한다", () => {
    render(<PremiumPanel source={source} credits={{ granted: 10, remaining: 7 }} onRemainingChange={() => undefined} />);
    expect(screen.getByRole("heading", { name: "이렇게 읽어 줘요" })).toBeInTheDocument();
    expect(screen.getByText(/말투만 바꿔 읽어 줘요. 새로운 운세를 만들지 않고/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "횟수는 이렇게 써요" })).toBeInTheDocument();
    expect(screen.getByText(/가입하면 10회를 받아요/)).toBeInTheDocument();
    expect(screen.getByText(/풀이를 만들지 못하면 쓰지 않아요/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "개인정보는 보내지 않아요" })).toBeInTheDocument();
  });

  test("준비된 낭독이면 AI 대신 준비된 낭독 고지를 보이고 횟수가 그대로라고 알려 준다", async () => {
    const request = vi.fn().mockResolvedValue({ ...ok, source: "prepared", remaining: 7 });
    render(<PremiumPanel source={source} credits={{ granted: 10, remaining: 7 }} onRemainingChange={() => undefined} request={request} />);
    fireEvent.click(screen.getByRole("button", { name: "프리미엄 풀이 듣기" }));
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText("준비된 낭독으로 읽어 드려요")).toBeInTheDocument();
    expect(within(dialog).queryByText("AI가 만든 가상 낭독이에요")).not.toBeInTheDocument();
    expect(within(dialog).getByText(/횟수는 쓰지 않았어요/)).toBeInTheDocument();
    expect(within(dialog).getByText(/남은 횟수 7회/)).toBeInTheDocument();
  });
});
