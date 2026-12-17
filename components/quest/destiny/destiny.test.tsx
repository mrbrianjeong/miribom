import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { buildDummyResult } from "@/components/fortune/dummy-result";
import { TAROT_IDS } from "@/lib/quest/types";

import { DestinyReveal, TarotAlbum } from "./index";

const result = buildDummyResult();

describe("DestinyReveal", () => {
  it("카드가 0장이어도 수호 카드를 소개하고, 잠긴 층은 안내만 보여 준다", () => {
    render(<DestinyReveal result={result} ownedCards={[]} />);
    expect(screen.getByText(/수호 카드는/)).toBeTruthy();
    expect(screen.getByText("모은 카드 0/22")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: /월별 여정/ }));
    expect(screen.getByText(/카드 8장부터 열려요/)).toBeTruthy();
    expect(screen.queryByRole("group", { name: "열두 달" })).toBeNull();
  });

  it("8장을 모으면 월별 여정이 열리고 12개의 달 버튼이 있다", () => {
    render(<DestinyReveal result={result} ownedCards={TAROT_IDS.slice(0, 8)} />);
    fireEvent.click(screen.getByRole("tab", { name: /월별 여정/ }));
    expect(screen.getByRole("group", { name: "열두 달" }).querySelectorAll("button")).toHaveLength(12);
  });

  it("22장을 모으면 제단에서 카드를 한 장씩 올려 열 장을 채운다", () => {
    render(<DestinyReveal result={result} ownedCards={[...TAROT_IDS]} initialTab="altar" />);
    const place = () => fireEvent.click(screen.getByRole("button", { name: /카드 올리기/ }));
    place();
    place();
    const empty = screen.getByRole("list", { name: "제단의 열 칸" }).querySelectorAll("svg[aria-label='아직 만나지 못한 카드']");
    expect(empty).toHaveLength(8);
  });
});

describe("TarotAlbum", () => {
  it("8장씩 세 쪽이고, 획득한 카드만 이름이 보인다", () => {
    const { container } = render(<TarotAlbum ownedCards={["fool", "sun"]} />);
    expect(screen.getByText("2/22")).toBeTruthy();
    expect(container.querySelectorAll("[aria-label^='타로 도감'] [role=group][aria-label*='/3)']")).toHaveLength(3);
    expect(container.querySelectorAll("li")).toHaveLength(22);
    expect(screen.getByRole("button", { name: "0번 바보" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "1번 아직 만나지 못한 카드" })).toBeTruthy();
  });

  it("카드를 누르면 상세가 열리고 돌아올 수 있다", () => {
    render(<TarotAlbum ownedCards={["fool"]} />);
    fireEvent.click(screen.getByRole("button", { name: "0번 바보" }));
    expect(screen.getByText("첫걸음의 카드", { exact: false })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /도감으로/ }));
    expect(screen.getByRole("region", { name: "타로 도감" })).toBeTruthy();
  });
});
