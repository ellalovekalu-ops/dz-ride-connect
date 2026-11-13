import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Building2, Loader2, MailCheck, Navigation, UserRound } from "lucide-react";
import { SiteHeader } from "@/components/dz/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useProfile } from "@/hooks/use-auth";
import { asRole, dashboardPath, type SignupRole } from "@/lib/roles";
import { isValidPhone, normalizePhone } from "@/lib/trips";
import { cn } from "@/lib/utils";

type Mode = "signin" | "signup" | "forgot";
type AuthSearch = { mode?: Mode | undefined; role?: SignupRole | undefined; redirect?: string | undefined };

function safeRedirect(v: unknown): string | undefined {
  return typeof v === "string" && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/auth") ? v : undefined;
}

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): AuthSearch => ({
    mode: s["mode"] === "signup" || s["mode"] === "forgot" || s["mode"] === "signin" ? s["mode"] : undefined,
    role: asRole(s["role"]),
    redirect: safeRedirect(s["redirect"]),
  }),
  head: () => ({
    meta: [
      { title: "Sign in or join — DZ Transportations" },
      { name: "description", content: "Sign in or create your DZ Transportations account as a rider, driver or vehicle owner." },
      { property: "og:title", content: "Join DZ Transportations" },
      { property: "og:description", content: "Riders, drivers and vehicle owners across Nigeria — create your account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

const ROLES: { id: SignupRole; label: string; hint: string; icon: typeof UserRound }[] = [
  { id: "customer", label: "Rider", hint: "Book rides", icon: UserRound },
  { id: "driver", label: "Driver", hint: "Drive & earn", icon: Navigation },
  { id: "owner", label: "Owner", hint: "List vehicles", icon: Building2 },
];

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user, ready } = useAuth();
  const profile = useProfile();
  const [mode, setMode] = useState<Mode>(search.mode ?? (search.role ? "signup" : "signin"));
  const [role, setRole] = useState<SignupRole>(search.role ?? "customer");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<{ kind: "confirm" | "reset"; email: string } | null>(null);

  // Already signed in → go to the right place.
  useEffect(() => {
    if (!ready || !user || profile.isLoading) return;
    if (search.redirect) void navigate({ to: search.redirect, replace: true });
    else void navigate({ to: dashboardPath(profile.data?.role), replace: true });
  }, [ready, user, profile.isLoading, profile.data?.role, search.redirect, navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        toast.success("Welcome back!");
      } else if (mode === "signup") {
        if (fullName.trim().length < 2) throw new Error("Please enter your full name");
        if (!isValidPhone(phone)) throw new Error("Please enter a valid Nigerian phone number, e.g. 0803 123 4567");
        if (password.length < 8) throw new Error("Password must be at least 8 characters");
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth`,
            data: { full_name: fullName.trim(), phone: normalizePhone(phone), role },
          },
        });
        if (error) throw error;
        if (!data.session) setSentTo({ kind: "confirm", email: email.trim() });
        else toast.success("Account created!");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setSentTo({ kind: "reset", email: email.trim() });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/50">
      <SiteHeader />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:py-14">
        <div className="relative hidden overflow-hidden rounded-[2rem] bg-gradient-navy p-10 text-navy-foreground shadow-elevated lg:block">
          <div className="absolute -right-20 -top-20 size-72 rounded-full bg-orange/30 blur-3xl" />
          <div className="relative">
            <p className="text-sm font-bold uppercase tracking-widest text-orange">DZ Transportations</p>
            <h1 className="mt-4 text-5xl font-bold leading-tight">One account. Every ride across Nigeria.</h1>
            <p className="mt-4 max-w-md text-lg opacity-80">Riders book cars, keke and motorcycles. Drivers accept trips. Owners manage their vehicles and drivers.</p>
          </div>
        </div>

        <div className="mx-auto w-full max-w-md animate-rise">
          {sentTo ? (
            <div className="rounded-3xl border bg-card p-8 text-center shadow-soft">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-orange-soft text-orange"><MailCheck className="size-8" /></span>
              <h2 className="mt-5 text-2xl font-bold text-navy">Check your email</h2>
              <p className="mt-2 text-muted-foreground">
                {sentTo.kind === "confirm"
                  ? <>We sent a confirmation link to <strong className="text-navy">{sentTo.email}</strong>. Open it to activate your account, then sign in.</>
                  : <>We sent a password reset link to <strong className="text-navy">{sentTo.email}</strong>.</>}
              </p>
              <Button variant="navy" size="lg" className="mt-6 w-full" onClick={() => { setSentTo(null); setMode("signin"); }}>Back to sign in</Button>
            </div>
          ) : (
            <div className="rounded-3xl border bg-card p-6 shadow-soft sm:p-8">
              {mode !== "forgot" && (
                <div className="grid grid-cols-2 gap-1 rounded-2xl bg-secondary p-1">
                  {(["signin", "signup"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      className={cn("rounded-xl py-2.5 text-sm font-semibold transition-colors", mode === m ? "bg-card text-navy shadow-soft" : "text-muted-foreground")}
                    >
                      {m === "signin" ? "Sign in" : "Create account"}
                    </button>
                  ))}
                </div>
              )}

              <h2 className="mt-6 text-2xl font-bold text-navy">
                {mode === "signin" ? "Welcome back" : mode === "signup" ? "Join DZ Transportations" : "Reset your password"}
              </h2>

              <form onSubmit={submit} className="mt-5 space-y-4">
                {mode === "signup" && (
                  <>
                    <div>
                      <Label>I am joining as</Label>
                      <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Account type">
                        {ROLES.map(({ id, label, hint, icon: Icon }) => (
                          <button
                            key={id}
                            type="button"
                            role="radio"
                            aria-checked={role === id}
                            onClick={() => setRole(id)}
                            className={cn(
                              "flex flex-col items-center gap-1 rounded-2xl border-2 px-2 py-3 text-center transition-all",
                              role === id ? "border-orange bg-orange-soft/60 text-navy" : "border-transparent bg-secondary/70 text-muted-foreground",
                            )}
                          >
                            <Icon className={cn("size-5", role === id && "text-orange")} />
                            <span className="text-sm font-bold">{label}</span>
                            <span className="text-[0.7rem]">{hint}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="fullName">Full name</Label>
                      <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" className="h-11 rounded-xl" required />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="phone">Phone number</Label>
                      <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0803 123 4567" autoComplete="tel" className="h-11 rounded-xl" required />
                      {role === "driver" && <p className="text-xs text-muted-foreground">Vehicle owners use this number to add you to their vehicle.</p>}
                    </div>
                  </>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className="h-11 rounded-xl" required />
                </div>
                {mode !== "forgot" && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      {mode === "signin" && (
                        <button type="button" onClick={() => setMode("forgot")} className="text-xs font-semibold text-orange hover:underline">Forgot password?</button>
                      )}
                    </div>
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      minLength={mode === "signup" ? 8 : undefined}
                      className="h-11 rounded-xl"
                      required
                    />
                  </div>
                )}
                <Button type="submit" variant="hero" size="xl" className="w-full" disabled={busy}>
                  {busy && <Loader2 className="animate-spin" />}
                  {mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
                </Button>
                {mode === "forgot" && (
                  <button type="button" onClick={() => setMode("signin")} className="w-full text-sm font-semibold text-muted-foreground hover:text-navy">Back to sign in</button>
                )}
              </form>
            </div>
          )}
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Just checking prices? <Link to="/book" className="font-semibold text-orange hover:underline">See fares</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
