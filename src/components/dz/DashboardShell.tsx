import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Bell, Building2, CarFront, Home, MapPin, Steering, UserRound } from "./icons";
import { Logo } from "./Logo";
import { cn } from "@/lib/utils";

const ITEMS = [
  { to: "/", label: "Home", icon: Home },
  { to: "/book", label: "Book", icon: MapPin },
  { to: "/customer", label: "Rider", icon: UserRound },
  { to: "/driver", label: "Driver", icon: Steering },
  { to: "/owner", label: "Owner", icon: Building2 },
] as const;

export function DashboardShell({
  title,
  subtitle,
  user,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  user: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const initials = user.split(" ").map((p) => p[0]).slice(0, 2).join("");
  return (
    <div className="min-h-screen bg-muted/60 lg:pl-72">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-72 flex-col bg-sidebar p-6 text-sidebar-foreground lg:flex">
        <Logo tone="light" />
        <nav className="mt-10 space-y-1">
          {ITEMS.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: true }}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground [&_svg]:text-orange" }}
            >
              <Icon className="size-5" />
              {label === "Book" ? "Book a ride" : label === "Home" ? "Home" : `${label} dashboard`}
            </Link>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl bg-gradient-orange p-5 text-orange-foreground">
          <CarFront className="size-7" />
          <p className="mt-3 font-display text-lg font-bold leading-tight">Earn with your vehicle</p>
          <p className="mt-1 text-sm opacity-90">List cars, keke or bikes and track every naira.</p>
        </div>
      </aside>

      {/* top bar */}
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="hidden lg:block">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">DZ Transportations</p>
          </div>
          <div className="flex items-center gap-2">
            <button className="relative grid size-10 place-items-center rounded-xl bg-secondary text-navy" aria-label="Notifications">
              <Bell className="size-5" />
              <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-orange" />
            </button>
            <span className="grid size-10 place-items-center rounded-xl bg-navy text-sm font-bold text-navy-foreground">{initials}</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between animate-rise">
          <div>
            <h1 className="text-3xl font-bold text-navy sm:text-4xl">{title}</h1>
            {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
          </div>
          {actions}
        </div>
        {children}
      </main>

      {/* mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur pb-safe lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {ITEMS.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: true }}
              className={cn("flex flex-col items-center gap-1 py-2.5 text-[0.7rem] font-semibold text-muted-foreground")}
              activeProps={{ className: "text-orange" }}
            >
              <Icon className="size-5" />
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "default" | "navy" | "orange";
}) {
  return (
    <div
      className={cn(
        "rounded-2xl p-5 shadow-soft",
        tone === "navy" && "bg-gradient-navy text-navy-foreground",
        tone === "orange" && "bg-gradient-orange text-orange-foreground",
        tone === "default" && "border bg-card",
      )}
    >
      <div className="flex items-center justify-between">
        <p className={cn("text-sm font-semibold", tone === "default" ? "text-muted-foreground" : "opacity-80")}>{label}</p>
        <span className={cn("grid size-9 place-items-center rounded-xl", tone === "default" ? "bg-orange-soft text-orange" : "bg-navy-foreground/15")}>
          <Icon className="size-4.5" />
        </span>
      </div>
      <p className={cn("mt-3 font-display text-2xl font-bold sm:text-3xl", tone === "default" && "text-navy")}>{value}</p>
      {hint && <p className={cn("mt-1 text-xs font-medium", tone === "default" ? "text-success" : "opacity-80")}>{hint}</p>}
    </div>
  );
}
