import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { useAuth, useProfile } from "@/hooks/use-auth";
import { dashboardPath } from "@/lib/roles";
import { cn } from "@/lib/utils";

const NAV = [{ to: "/book", label: "Book a ride" }] as const;

export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const [open, setOpen] = useState(false);
  const tone = overlay ? "light" : "dark";
  const { user, ready } = useAuth();
  const profile = useProfile();
  const signedIn = ready && !!user;
  const account = signedIn ? (
    <Link to={dashboardPath(profile.data?.role)} onClick={() => setOpen(false)}>My dashboard</Link>
  ) : (
    <Link to="/auth" onClick={() => setOpen(false)}>Sign in</Link>
  );
  return (
    <header className={cn("z-40 w-full", overlay ? "absolute inset-x-0 top-0" : "sticky top-0 border-b bg-background/85 backdrop-blur")}>
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
        <Logo tone={tone} />
        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                overlay ? "text-navy-foreground/80 hover:bg-navy-foreground/10 hover:text-navy-foreground" : "text-muted-foreground hover:bg-secondary hover:text-navy",
              )}
              activeProps={{ className: overlay ? "text-navy-foreground" : "text-navy bg-secondary" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <Button asChild variant={overlay ? "glass" : "outline"} size="lg">{account}</Button>
          <Button asChild variant="hero" size="lg">
            <Link to="/book">Book now</Link>
          </Button>
        </div>
        <button
          className={cn("grid size-10 place-items-center rounded-xl md:hidden", overlay ? "bg-navy-foreground/10 text-navy-foreground" : "bg-secondary text-navy")}
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      {open && (
        <div className="mx-4 mb-4 rounded-2xl border bg-card p-3 shadow-elevated md:hidden animate-rise">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 font-semibold text-navy hover:bg-secondary">
              {n.label}
            </Link>
          ))}
          <Button asChild variant="outline" size="lg" className="mt-2 w-full">{account}</Button>
          <Button asChild variant="hero" size="lg" className="mt-2 w-full">
            <Link to="/book" onClick={() => setOpen(false)}>Book now</Link>
          </Button>
        </div>
      )}
    </header>
  );
}
