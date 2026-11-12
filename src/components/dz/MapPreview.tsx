import { cn } from "@/lib/utils";

const ROUTE = "M 60 250 C 140 240, 150 150, 230 140 S 330 70, 400 60";

export function MapPreview({
  from,
  to,
  animate = true,
  className,
}: {
  from?: string | undefined;
  to?: string | undefined;
  animate?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden rounded-3xl bg-map", className)}>
      {/* faux roads */}
      <svg viewBox="0 0 460 310" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <path d="M -10 200 L 470 120" className="stroke-card" strokeWidth="14" fill="none" />
        <path d="M 120 -10 L 200 320" className="stroke-card" strokeWidth="10" fill="none" />
        <path d="M 300 -10 L 340 320" className="stroke-card" strokeWidth="8" fill="none" />
        <circle cx="380" cy="230" r="46" className="fill-success/15" />
        <path d={ROUTE} className="stroke-navy/15" strokeWidth="12" fill="none" strokeLinecap="round" />
        <path d={ROUTE} className="stroke-orange" strokeWidth="5" fill="none" strokeLinecap="round" strokeDasharray="10 8" />
        <circle cx="60" cy="250" r="9" className="fill-navy" />
        <circle cx="60" cy="250" r="4" className="fill-card" />
        <circle cx="400" cy="60" r="9" className="fill-orange" />
        <circle cx="400" cy="60" r="4" className="fill-card" />
      </svg>
      {animate && (
        <div className="absolute inset-0" aria-hidden>
          <svg viewBox="0 0 460 310" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
            <circle r="8" className="fill-orange">
              <animateMotion dur="5s" repeatCount="indefinite" path={ROUTE} />
            </circle>
            <circle r="14" className="fill-orange/25">
              <animateMotion dur="5s" repeatCount="indefinite" path={ROUTE} />
            </circle>
          </svg>
        </div>
      )}
      {(from || to) && (
        <div className="absolute inset-x-3 bottom-3 grid gap-2 sm:inset-x-4 sm:bottom-4">
          {from && (
            <div className="flex items-center gap-2 rounded-xl bg-card/95 px-3 py-2 text-sm shadow-soft backdrop-blur">
              <span className="size-2.5 shrink-0 rounded-full bg-navy" />
              <span className="truncate font-semibold text-navy">{from}</span>
            </div>
          )}
          {to && (
            <div className="flex items-center gap-2 rounded-xl bg-card/95 px-3 py-2 text-sm shadow-soft backdrop-blur">
              <span className="size-2.5 shrink-0 rounded-full bg-orange" />
              <span className="truncate font-semibold text-navy">{to}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
