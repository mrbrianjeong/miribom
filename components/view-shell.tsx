"use client";

import { MonitorIcon, SmartphoneIcon } from "lucide-react";
import { useRef, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";

import { Wordmark } from "@/components/brand/wordmark";
import { cn } from "@/lib/utils";

const KEY = "miribom:view";
const EVENT = "miribom:view-change";

type Mode = "pc" | "mobile";

function subscribeMode(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}
function readMode(): Mode {
  try {
    return window.localStorage.getItem(KEY) === "mobile" ? "mobile" : "pc";
  } catch {
    return "pc";
  }
}
function writeMode(mode: Mode) {
  try {
    window.localStorage.setItem(KEY, mode);
  } catch {
    // Private mode: the switch just will not stick.
  }
  window.dispatchEvent(new Event(EVENT));
}

const WIDE = "(min-width: 768px)";
function subscribeWide(cb: () => void) {
  const m = window.matchMedia(WIDE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}
const noop = () => () => {};

type ViewShellProps = { header: React.ReactNode; children: React.ReactNode };

/**
 * Lets a visitor on a wide screen look at the phone layout. The phone view is the same
 * site inside a 390px iframe, so every breakpoint behaves exactly as on a real phone.
 * Phones and the iframe itself never show the switch.
 */
export function ViewShell({ header, children }: ViewShellProps) {
  const mode = useSyncExternalStore(subscribeMode, readMode, () => "pc" as Mode);
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => false);
  const embedded = useSyncExternalStore(noop, () => window.self !== window.top, () => false);
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const frame = useRef<HTMLIFrameElement>(null);

  if (embedded || !wide) {
    return (
      <>
        {header}
        {children}
      </>
    );
  }

  if (mode === "mobile") {
    const backToPc = () => {
      // Open the page the phone view is on, so the visitor does not lose their place.
      let target = `${pathname}${search ? `?${search}` : ""}`;
      try {
        const loc = frame.current?.contentWindow?.location;
        if (loc) target = `${loc.pathname}${loc.search}`;
      } catch {
        // Cross-origin redirect (for example a sign-in provider): fall back to the outer path.
      }
      writeMode("pc");
      // A full load, so the server renders the PC layout for the page the phone view was on.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      if (target !== `${pathname}${search ? `?${search}` : ""}`) window.location.assign(target);
    };
    return (
      <div className="flex h-dvh flex-col items-center overflow-hidden bg-muted/60">
        <div className="flex h-12 w-full max-w-5xl items-center justify-between px-6">
          <Wordmark className="text-2xl" />
          <SwitchButtons mode={mode} onPc={backToPc} onMobile={() => {}} />
        </div>
        <div className="flex min-h-0 flex-1 items-start pb-6">
          <div className="rounded-[2.75rem] border-[10px] border-neutral-900 bg-neutral-900 shadow-2xl">
            <iframe
              ref={frame}
              title="모바일 화면 미리보기"
              src={`${pathname}${search ? `?${search}` : ""}`}
              className="block h-[min(844px,calc(100dvh-6.5rem))] w-[390px] rounded-[2rem] bg-background"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {header}
      {children}
      <div className="fixed right-4 bottom-4 z-20 max-md:hidden">
        <SwitchButtons mode={mode} onPc={() => {}} onMobile={() => writeMode("mobile")} floating />
      </div>
    </>
  );
}

function SwitchButtons({ mode, onPc, onMobile, floating }: { mode: Mode; onPc: () => void; onMobile: () => void; floating?: boolean }) {
  const base = "flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors";
  return (
    <div
      role="group"
      aria-label="화면 보기 방식"
      className={cn("flex items-center gap-1 rounded-full border bg-background p-1", floating && "shadow-lg")}
    >
      <button type="button" aria-pressed={mode === "pc"} onClick={onPc} className={cn(base, mode === "pc" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
        <MonitorIcon aria-hidden className="size-4" />
        PC
      </button>
      <button type="button" aria-pressed={mode === "mobile"} onClick={onMobile} className={cn(base, mode === "mobile" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
        <SmartphoneIcon aria-hidden className="size-4" />
        모바일
      </button>
    </div>
  );
}
