import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function Logo({ tone = "dark", className }: { tone?: "dark" | "light"; className?: string }) {
  return (
    <Link to="/" className={cn("flex items-center gap-2.5", className)} aria-label="DZ Transportations home">
      <span className="relative grid size-9 place-items-center rounded-xl bg-gradient-orange font-display text-sm font-extrabold text-orange-foreground shadow-glow">
        DZ
      </span>
      <span className="leading-none">
        <span className={cn("block font-display text-lg font-bold tracking-tight", tone === "light" ? "text-navy-foreground" : "text-navy")}>
          DZ Transportations
        </span>
        <span className={cn("block text-[0.65rem] font-semibold uppercase tracking-[0.2em]", tone === "light" ? "text-navy-foreground/60" : "text-muted-foreground")}>
          Move across Naija
        </span>
      </span>
    </Link>
  );
}
