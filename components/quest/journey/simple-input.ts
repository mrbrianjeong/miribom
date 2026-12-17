// Minimal keyboard ActionSource until the engine's mission frame (components/quest/shell)
// takes over mission input. Same event rules as the contract in lib/quest/types.ts for
// the actions it covers: arrows, Space/Enter as act (with one mash tick per press).

import type { ActionEvent, ActionName, ActionSource } from "@/lib/quest/types";

type Button = Exclude<ActionName, "tilt" | "point">;

const KEYS: Record<string, Button> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", " ": "act", Enter: "act" };

export function createKeyboardSource(target: Window): { source: ActionSource; dispose: () => void } {
  const listeners = new Set<(e: ActionEvent) => void>();
  const down = new Set<Button>();
  const emit = (e: ActionEvent) => listeners.forEach((l) => l(e));

  const onDown = (ev: KeyboardEvent) => {
    const action = KEYS[ev.key];
    if (!action || ev.repeat) return;
    ev.preventDefault();
    down.add(action);
    emit({ type: "press", action });
    if (action === "act") {
      emit({ type: "press", action: "mash" });
      emit({ type: "release", action: "mash" });
    }
  };
  const onUp = (ev: KeyboardEvent) => {
    const action = KEYS[ev.key];
    if (!action) return;
    down.delete(action);
    emit({ type: "release", action });
  };
  target.addEventListener("keydown", onDown);
  target.addEventListener("keyup", onUp);

  return {
    source: {
      subscribe: (l) => {
        listeners.add(l);
        return () => listeners.delete(l);
      },
      isDown: (a) => down.has(a),
      getTilt: () => (down.has("right") ? 1 : 0) - (down.has("left") ? 1 : 0),
    },
    dispose: () => {
      target.removeEventListener("keydown", onDown);
      target.removeEventListener("keyup", onUp);
    },
  };
}
