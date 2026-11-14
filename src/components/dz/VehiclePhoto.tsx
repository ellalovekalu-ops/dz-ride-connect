import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { VEHICLE_IMAGE } from "./vehicle-images";
import { fromDbVehicleType } from "@/lib/trips";
import { cn } from "@/lib/utils";

export const VEHICLE_PHOTO_BUCKET = "vehicle-photos";

/** Shows the owner's uploaded photo (private storage, signed link) or the stock illustration for the vehicle type. */
export function VehiclePhoto({ path, type, alt = "", className }: { path: string | null | undefined; type: string; alt?: string; className?: string }) {
  const signed = useQuery({
    queryKey: ["vehicle-photo", path],
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(VEHICLE_PHOTO_BUCKET).createSignedUrl(path!, 60 * 60);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  if (path && signed.data) {
    return <img src={signed.data} alt={alt} loading="lazy" className={cn("object-cover", className)} />;
  }
  return <img src={VEHICLE_IMAGE[fromDbVehicleType(type)]} alt={alt} width={1024} height={768} loading="lazy" className={cn("object-contain", className)} />;
}
