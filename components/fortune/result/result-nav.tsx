import { cn } from "@/lib/utils";

export const RESULT_NAV_ITEMS = [
  { id: "natal", label: "원국" },
  { id: "correction", label: "보정" },
  { id: "luck", label: "대운" },
  { id: "annual", label: "세운" },
  { id: "themes", label: "테마" },
  { id: "monthly", label: "월운" },
  { id: "zodiac", label: "띠" },
] as const;

const linkClass = "rounded-md px-3 py-1.5 max-md:py-2.5 text-xs max-md:text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground";

/** Phone: sticky chip row under the header. PC: sticky side list. Same links, same order. */
export function ResultNav() {
  return (
    <>
      <nav
        aria-label="결과 목차"
        className="sticky top-0 z-10 -mx-4 border-b bg-background/95 px-4 py-2 backdrop-blur md:hidden"
      >
        <ul className="flex gap-1 overflow-x-auto">
          {RESULT_NAV_ITEMS.map((item) => (
            <li key={item.id} className="shrink-0">
              <a href={`#${item.id}`} className={cn(linkClass, "inline-block bg-muted/60")}>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="결과 목차" className="sticky top-6 hidden self-start md:block">
        <ul className="flex flex-col gap-0.5">
          {RESULT_NAV_ITEMS.map((item) => (
            <li key={item.id}>
              <a href={`#${item.id}`} className={cn(linkClass, "block")}>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
