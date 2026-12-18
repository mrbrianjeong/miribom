import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { MissionFrame } from "./mission-frame";
import { registerMission, resetRegistryForTests } from "@/lib/quest/registry";
import { createProgress, DEFAULT_SETTINGS } from "@/lib/quest/progress";
import type { MissionProps, QuestProgress, QuestSettings } from "@/lib/quest/types";

afterEach(() => {
  cleanup();
  resetRegistryForTests();
});

function TestMission(props: MissionProps) {
  return (
    <div>
      <button onClick={props.onSuccess}>win</button>
      <button onClick={props.onFail}>lose</button>
      <span data-testid="meta">{`${props.difficulty}|${props.failures}|${props.holdInsteadOfMash}|${props.award}`}</span>
    </div>
  );
}

function register() {
  registerMission({
    id: "m01-ladder",
    place: "castle",
    floor: 1,
    title: "테스트 사다리",
    brief: "테스트 소개",
    award: "magician",
    load: async () => ({ default: TestMission }),
  });
}

function Harness({ onDone = vi.fn(), onExit = vi.fn(), initial }: { onDone?: (r: "success" | "skipped") => void; onExit?: () => void; initial?: QuestProgress }) {
  const [progress, setProgress] = useState(initial ?? createProgress());
  const [settings, setSettings] = useState<QuestSettings>(DEFAULT_SETTINGS);
  return (
    <div style={{ height: 600 }}>
      <MissionFrame
        missionId="m01-ladder"
        progress={progress}
        settings={settings}
        update={(fn) => setProgress(fn)}
        updateSettings={(patch) => setSettings((s) => ({ ...s, ...patch }))}
        onExit={onExit}
        onDone={onDone}
      />
      <output data-testid="cards">{progress.cards.join(",")}</output>
    </div>
  );
}

// Suspense resumes need an async act in jsdom.
async function press(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

describe("MissionFrame", () => {
  it("shows the brief first, then starts the mission", async () => {
    register();
    render(<Harness />);
    expect(screen.getByText("테스트 소개")).toBeTruthy();
    expect(screen.queryByText("win")).toBeNull();
    await press("시작");
    await waitFor(() => expect(screen.getByText("win")).toBeTruthy());
    expect(screen.getByTestId("meta").textContent).toBe("normal|0|false|magician");
  });

  it("awards the card on success and reports done", async () => {
    register();
    const onDone = vi.fn();
    render(<Harness onDone={onDone} />);
    await press("시작");
    await act(async () => {
      fireEvent.click(await screen.findByText("win"));
    });
    expect(screen.getByTestId("cards").textContent).toBe("magician");
    await press("계속");
    expect(onDone).toHaveBeenCalledWith("success");
  });

  it("offers retry, and only after 3 failures the just-take-it option", async () => {
    register();
    const onDone = vi.fn();
    render(<Harness onDone={onDone} />);
    await press("시작");
    for (let i = 0; i < 3; i++) {
      await act(async () => {
        fireEvent.click(await screen.findByText("lose"));
      });
      if (i < 2) {
        expect(screen.queryByRole("button", { name: "그냥 받기" })).toBeNull();
        await press("다시 하기");
        await waitFor(() => expect(screen.getByTestId("meta").textContent).toContain(`|${i + 1}|`));
      }
    }
    expect(screen.getByTestId("cards").textContent).toBe("");
    await press("그냥 받기");
    expect(screen.getByTestId("cards").textContent).toBe("magician");
    await press("계속");
    expect(onDone).toHaveBeenCalledWith("skipped");
  });

  it("passes easy mode and hold-instead-of-mash to the mission", async () => {
    register();
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "쉬운 모드" }));
    fireEvent.click(screen.getByRole("button", { name: "연타 대신 누르고 있기" }));
    await press("시작");
    await waitFor(() => expect(screen.getByTestId("meta").textContent).toBe("easy|0|true|magician"));
  });

  it("exit works from the HUD", () => {
    register();
    const onExit = vi.fn();
    render(<Harness onExit={onExit} />);
    fireEvent.click(screen.getAllByRole("button", { name: "나가기" })[0]);
    expect(onExit).toHaveBeenCalled();
  });

  it("works with the placeholder mission and keyboard input (mash)", async () => {
    resetRegistryForTests();
    render(<Harness />);
    await press("시작");
    await screen.findByRole("progressbar", {}, { timeout: 5000 });
    for (let i = 0; i < 20; i++) {
      act(() => {
        fireEvent.keyDown(window, { key: " " });
        fireEvent.keyUp(window, { key: " " });
      });
    }
    await waitFor(() => expect(screen.getByTestId("cards").textContent).toBe("magician"));
  });

  it("keyboard is ignored before the mission starts", () => {
    register();
    render(<Harness />);
    fireEvent.keyDown(window, { key: " " });
    expect(screen.getByText("테스트 소개")).toBeTruthy();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("unknown mission id shows a safe message", () => {
    render(
      <MissionFrame
        missionId="zzz"
        progress={createProgress()}
        settings={DEFAULT_SETTINGS}
        update={() => {}}
        updateSettings={() => {}}
        onExit={() => {}}
        onDone={() => {}}
      />,
    );
    expect(screen.getByText("알 수 없는 미션이에요.")).toBeTruthy();
  });

  it("uses a 3-part, non-scrolling layout", () => {
    register();
    const { container } = render(<Harness />);
    const root = container.querySelector("header")!.parentElement!;
    expect(root.className).toContain("overflow-hidden");
    expect(root.querySelector("main")).toBeTruthy();
    expect(root.querySelector("footer")).toBeTruthy();
  });
});
