import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ratesFromRows } from "./fare";

export const fareRatesQuery = queryOptions({
  queryKey: ["fare-rates"],
  staleTime: 30_000,
  retry: false,
  queryFn: async () => {
    const { data, error } = await supabase.from("fare_settings").select("vehicle_type, per_km");
    if (error) throw error;
    return ratesFromRows(data);
  },
});