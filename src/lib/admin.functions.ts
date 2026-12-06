import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isValidFareRate, ratesFromRows } from "./fare";

const rate = z.number().refine(isValidFareRate, "Enter a positive rate with at most two decimal places");

export const saveFareRates = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ car: rate, keke: rate, bike: rate }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleError) throw roleError;
    if (!admin) throw new Error("Admin access required");
    const { error } = await context.supabase.rpc("save_fare_rates", { _car: data.car, _keke: data.keke, _bike: data.bike });
    if (error) throw error;
    const { data: rows, error: readError } = await context.supabase.from("fare_settings").select("vehicle_type, per_km");
    if (readError) throw readError;
    return ratesFromRows(rows);
  });