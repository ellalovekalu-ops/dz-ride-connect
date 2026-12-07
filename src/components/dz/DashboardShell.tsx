import { Link } from "@tanstack/react-router";
import type { ComponentType, ReactNode } from "react";
import { LogOut } from "lucide-react";
import { Building2, CarFront, Home, MapPin, Steering, UserRound } from "./icons";
import { Logo } from "./Logo";
import { useProfile, useSignOut } from "@/hooks/use-auth";
import { ROLE_LABEL, type Role } from "@/lib/roles";
import { cn } from "@/lib/utils";

type NavItem = { to: "/" | "/book" | "/customer" | "/driver" | "/owner" | "/admin"; label: string; long: string; icon: ComponentType<{ className?: string }> };

const HOME: NavItem = { to: "/", label: "Home", long: "Home", icon: Home };
const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  customer: [HOME, { to: "/book", label: "Book", long: "Book a ride", icon: MapPin }, { to: "/customer", label: "My rides", long: "Rider dashboard", icon: UserRound }],
  driver: [HOME, { to: "/driver", label: "Driver", long: "Driver dashboard", icon: Steering }],
  owner: [HOME, { to: "/owner", label: "Fleet", long: "Owner dashboard", icon: Building2 }],
  admin: [HOME, { to: "/admin", label: "Admin", long: "Admin dashboard", icon: Building2 }],
};

export function DashboardShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const profile = useProfile();
  const signOut = useSignOut();
  const role = (profile.data?.role ?? "customer") as Role;
  const items = NAV_BY_ROLE[role] ?? [HOME];
  const name = profile.data?.full_name || "";
  const initials = name.split(" ").filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase() || "DZ";

  return (
    <div className="min-h-screen bg-muted/60 lg:pl-72">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-72 flex-col bg-sidebar p-6 text-sidebar-foreground lg:flex">
        <Logo tone="light" />
        <nav className="mt-10 space-y-1">
          {items.map(({ to, long, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: true }}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground [&_svg]:text-orange" }}
            >
              <Icon className="size-5" />
              {long}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          {role === "customer" && (
            <div className="rounded-2xl bg-gradient-orange p-5 text-orange-foreground">
              <CarFront className="size-7" />
              <p className="mt-3 font-display text-lg font-bold leading-tight">Rides in all 36 states</p>
              <p className="mt-1 text-sm opacity-90">Car, keke or motorcycle — priced by distance.</p>
            </div>
          )}
          <button
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <LogOut className="size-5" /> Sign out
          </button>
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
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-navy">{name || "\u00a0"}</p>
              <p className="text-xs text-muted-foreground">{ROLE_LABEL[role]}</p>
            </div>
            <span className="grid size-10 place-items-center rounded-xl bg-navy text-sm font-bold text-navy-foreground">{initials}</span>
            <button onClick={signOut} className="grid size-10 place-items-center rounded-xl bg-secondary text-navy lg:hidden" aria-label="Sign out">
              <LogOut className="size-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between animate-rise">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold text-navy sm:text-4xl">{title}</h1>
            {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
          </div>
          {actions}
        </div>
        {children}
      </main>

      {/* mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur pb-safe lg:hidden">
        <div className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
          {items.map(({ to, label, icon: Icon }) => (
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
  icon: ComponentType<{ className?: string }>;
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
      {hint && <p className={cn("mt-1 text-xs font-medium", tone === "default" ? "text-muted-foreground" : "opacity-80")}>{hint}</p>}
    </div>
  );
}
