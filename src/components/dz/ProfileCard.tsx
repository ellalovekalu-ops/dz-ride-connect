import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { isValidPhone, normalizePhone } from "@/lib/trips";
import type { Profile } from "./RoleGate";
import { VerificationBadge } from "./VerificationBadge";

export function ProfileCard({ profile, showLicence = false }: { profile: Profile; showLicence?: boolean }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [licence, setLicence] = useState(profile.driver_license_number ?? "");

  const save = useMutation({
    mutationFn: async () => {
      if (fullName.trim().length < 2) throw new Error("Please enter your full name");
      if (!isValidPhone(phone)) throw new Error("Please enter a valid Nigerian phone number");
      const update: { full_name: string; phone: string; driver_license_number?: string | null } = { full_name: fullName.trim(), phone: normalizePhone(phone) };
      if (showLicence) update.driver_license_number = licence.trim().toUpperCase() || null;
      const { error } = await supabase.from("profiles").update(update).eq("id", profile.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Profile saved");
      setEditing(false);
      void qc.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save"),
  });

  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate(); };

  return (
    <section className="rounded-3xl border bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-navy">Your account</h2>
        {!editing && <Button variant="ghost" size="sm" onClick={() => setEditing(true)}><Pencil /> Edit</Button>}
      </div>
      {editing ? (
        <form onSubmit={submit} className="mt-3 space-y-3">
          <div className="space-y-1.5"><Label htmlFor="pf-name">Full name</Label><Input id="pf-name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-11 rounded-xl" /></div>
          <div className="space-y-1.5"><Label htmlFor="pf-phone">Phone</Label><Input id="pf-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-11 rounded-xl" /></div>
          {showLicence && (
            <div className="space-y-1.5">
              <Label htmlFor="pf-licence">Driver's licence number</Label>
              <Input id="pf-licence" value={licence} onChange={(e) => setLicence(e.target.value)} placeholder="e.g. ABC12345AA67" className="h-11 rounded-xl" />
              <p className="text-xs text-muted-foreground">Changing your licence number sends your account back for verification.</p>
            </div>
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
            <Button type="submit" variant="hero" disabled={save.isPending}>{save.isPending && <Loader2 className="animate-spin" />} Save</Button>
          </div>
        </form>
      ) : (
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Name</dt><dd className="truncate font-semibold text-navy">{profile.full_name || "—"}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Phone</dt><dd className="font-semibold text-navy">{profile.phone || "—"}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Email</dt><dd className="truncate font-semibold text-navy">{user?.email ?? "—"}</dd></div>
          {showLicence && (
            <>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Licence</dt><dd className="font-semibold text-navy">{profile.driver_license_number || "Not added"}</dd></div>
              <div className="flex items-center justify-between gap-3"><dt className="text-muted-foreground">Verification</dt><dd><VerificationBadge status={profile.verification_status} /></dd></div>
            </>
          )}
        </dl>
      )}
    </section>
  );
}
