export type Role = "customer" | "driver" | "owner" | "admin";
export type SignupRole = "customer" | "driver" | "owner";

export const ROLE_LABEL: Record<Role, string> = {
  customer: "Rider",
  driver: "Driver",
  owner: "Vehicle owner",
  admin: "Admin",
};

export function dashboardPath(role: string | null | undefined): "/customer" | "/driver" | "/owner" | "/admin" {
  if (role === "admin") return "/admin";
  if (role === "driver") return "/driver";
  if (role === "owner") return "/owner";
  return "/customer";
}

export function asRole(v: unknown): SignupRole | undefined {
  return v === "customer" || v === "driver" || v === "owner" ? v : undefined;
}
