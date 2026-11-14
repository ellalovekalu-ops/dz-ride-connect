import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProfile } from "@/hooks/use-auth";
import type { Tables } from "@/integrations/supabase/types";
import { dashboardPath, ROLE_LABEL, type Role } from "@/lib/roles";

export type Profile = Tables<"profiles">;

export function PageLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="grid min-h-[40vh] place-items-center text-center">
      <div>
        <Loader2 className="mx-auto size-8 animate-spin text-orange" />
        <p className="mt-3 text-sm font-medium text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

export function ErrorNote({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-center">
      <AlertTriangle className="mx-auto size-6 text-destructive" />
      <p className="mt-2 font-semibold text-navy">Something went wrong</p>
      <p className="text-sm text-muted-foreground">{error instanceof Error ? error.message : "Please try again."}</p>
      {onRetry && <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

/** Renders children only for the given account type; otherwise points the user to their own dashboard. */
export function RoleGate({ role, children }: { role: Role; children: (profile: Profile) => ReactNode }) {
  const profile = useProfile();
  if (profile.isLoading) return <div className="min-h-screen bg-muted/60"><PageLoader label="Loading your account…" /></div>;
  if (profile.error) return <div className="mx-auto max-w-md p-6"><ErrorNote error={profile.error} onRetry={() => profile.refetch()} /></div>;
  if (!profile.data) {
    return (
      <div className="mx-auto grid min-h-screen max-w-md place-items-center p-6 text-center">
        <div>
          <p className="text-xl font-bold text-navy">We couldn't find your profile</p>
          <p className="mt-2 text-muted-foreground">Your account exists but has no DZ profile yet. Please contact support.</p>
        </div>
      </div>
    );
  }
  if (profile.data.role !== role) {
    return (
      <div className="mx-auto grid min-h-screen max-w-md place-items-center p-6 text-center">
        <div className="rounded-3xl border bg-card p-8 shadow-soft">
          <p className="text-xl font-bold text-navy">This page is for {ROLE_LABEL[role].toLowerCase()}s</p>
          <p className="mt-2 text-muted-foreground">You're signed in as a {ROLE_LABEL[profile.data.role as Role]?.toLowerCase() ?? "user"}.</p>
          <Button asChild variant="hero" size="lg" className="mt-5"><Link to={dashboardPath(profile.data.role)}>Go to my dashboard</Link></Button>
        </div>
      </div>
    );
  }
  return <>{children(profile.data)}</>;
}
