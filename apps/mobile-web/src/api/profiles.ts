import { useQuery } from "@tanstack/react-query";
import type { Profile } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";

/** Os 4 usuários internos — usado no editor de metas e em pickers de responsável. */
export function useProfiles() {
  return useQuery({
    queryKey: ["profiles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("active", true)
        .order("full_name");
      if (error) throw error;
      return data as Profile[];
    },
  });
}
