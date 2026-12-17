"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Act } from "./use-actions";

type PadProps = {
  label: string;
  children: ReactNode;
  className?: string;
  /** 눌렀을 때. 누르고 있는 동안을 쓰는 미션은 onUp과 함께 쓴다. */
  onDown: () => void;
  onUp?: () => void;
  disabled?: boolean;
};

/** 화면 조작 버튼. 포인터(마우스·터치)로만 동작하고 키보드는 useActions가 받는다. */
export function Pad({ label, children, className, onDown, onUp, disabled }: PadProps) {
  return (
    <button
      type="button"
      data-pad="true"
      tabIndex={-1}
      aria-label={label}
      disabled={disabled}
      onContextMenu={(e) => e.preventDefault()}
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        onDown();
      }}
      onPointerUp={() => onUp?.()}
      onPointerCancel={() => onUp?.()}
      onLostPointerCapture={() => onUp?.()}
      className={cn(
        "flex h-14 min-w-16 flex-1 touch-none items-center justify-center rounded-xl border bg-card px-4 text-base font-medium shadow-sm select-none active:translate-y-px active:bg-accent disabled:opacity-50",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** ◀ ▶ 한 쌍. 누르는 동안 해당 액션이 유지된다. */
export function LeftRightPad({ press, release, disabled }: { press: (a: Act) => void; release: (a: Act) => void; disabled?: boolean }) {
  return (
    <>
      <Pad label="왼쪽" disabled={disabled} onDown={() => press("left")} onUp={() => release("left")}>
        ◀
      </Pad>
      <Pad label="오른쪽" disabled={disabled} onDown={() => press("right")} onUp={() => release("right")}>
        ▶
      </Pad>
    </>
  );
}
