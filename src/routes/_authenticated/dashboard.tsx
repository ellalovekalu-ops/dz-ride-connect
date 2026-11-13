import { createFileRoute, Navigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useProfile } from "@/hooks/use-auth";
import { dashboardPath } from "@/lib/roles";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Your dashboard — DZ Transportations" },
      { name: "description", content: "Opening your DZ Transportations dashboard." },
      { property: "og:title", content: "Your dashboard — DZ Transportations" },
      { property: "og:description", content: "Opening your DZ Transportations dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardRedirect,
});

function DashboardRedirect() {
  const profile = useProfile();
  if (profile.isLoading) {
    return <div className="grid min-h-screen place-items-center"><Loader2 className="size-8 animate-spin text-orange" /></div>;
  }
  return <Navigate to={dashboardPath(profile.data?.role)} replace />;
}
