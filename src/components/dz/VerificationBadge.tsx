import { BadgeCheck, Clock, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function VerificationBadge({ status, className }: { status: string; className?: string }) {
  const s = status === "verified" ? "verified" : status === "rejected" ? "rejected" : "pending";
  const Icon = s === "verified" ? BadgeCheck : s === "rejected" ? XCircle : Clock;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold",
        s === "verified" && "bg-success/10 text-success",
        s === "pending" && "bg-orange-soft text-accent-foreground",
        s === "rejected" && "bg-destructive/10 text-destructive",
        className,
      )}
    >
      <Icon className="size-3.5" />
      {s === "verified" ? "Verified" : s === "rejected" ? "Rejected" : "Pending verification"}
    </span>
  );
}
