import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { KeyRound, Loader2 } from "lucide-react";
import { SiteHeader } from "@/components/dz/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password — DZ Transportations" },
      { name: "description", content: "Choose a new password for your DZ Transportations account." },
      { property: "og:title", content: "Set a new password — DZ Transportations" },
      { property: "og:description", content: "Choose a new password for your DZ Transportations account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const isRecovery = window.location.hash.includes("type=recovery");
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    void supabase.auth.getSession().then(({ data: s }) => { if (s.session && isRecovery) setReady(true); else if (s.session) setReady(true); });
    return () => data.subscription.unsubscribe();
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) { toast.error("Password must be at least 8 characters"); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Password updated");
    void navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-screen bg-muted/50">
      <SiteHeader />
      <div className="mx-auto max-w-md px-4 py-12 animate-rise">
        <div className="rounded-3xl border bg-card p-6 shadow-soft sm:p-8">
          <span className="grid size-12 place-items-center rounded-2xl bg-orange-soft text-orange"><KeyRound className="size-6" /></span>
          <h1 className="mt-4 text-2xl font-bold text-navy">Set a new password</h1>
          {!ready ? (
            <p className="mt-2 text-muted-foreground">Open this page from the reset link in your email. If the link has expired, request a new one from the sign-in page.</p>
          ) : (
            <form onSubmit={submit} className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="newPassword">New password</Label>
                <Input id="newPassword" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} autoComplete="new-password" className="h-11 rounded-xl" required />
              </div>
              <Button type="submit" variant="hero" size="xl" className="w-full" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />} Save password
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
