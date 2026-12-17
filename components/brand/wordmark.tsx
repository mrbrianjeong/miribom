import { cn } from "@/lib/utils";

/**
 * 미리BOM wordmark. "미리" in the ink colour, "BOM" in a plum-to-rose gradient with a
 * five-petal blossom after it. The accessible name stays the plain brand name.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5 font-brand leading-none tracking-tight", className)}>
      <span className="sr-only">미리봄</span>
      <span aria-hidden className="text-foreground">
        미리
      </span>
      <span
        aria-hidden
        className="bg-linear-to-br from-primary via-village-plum to-primary bg-clip-text text-transparent [-webkit-text-stroke:0.5px_transparent]"
      >
        BOM
      </span>
      <svg aria-hidden viewBox="0 0 24 24" className="-mt-2 ml-0.5 size-[0.55em] shrink-0 text-primary">
        <g fill="currentColor">
          <ellipse cx="12" cy="5" rx="3.4" ry="4.4" />
          <ellipse cx="12" cy="5" rx="3.4" ry="4.4" transform="rotate(72 12 12)" />
          <ellipse cx="12" cy="5" rx="3.4" ry="4.4" transform="rotate(144 12 12)" />
          <ellipse cx="12" cy="5" rx="3.4" ry="4.4" transform="rotate(216 12 12)" />
          <ellipse cx="12" cy="5" rx="3.4" ry="4.4" transform="rotate(288 12 12)" />
        </g>
        <circle cx="12" cy="12" r="2.6" fill="var(--village-gold)" />
      </svg>
    </span>
  );
}
