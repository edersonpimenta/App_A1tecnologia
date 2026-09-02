import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Organization } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";
import { queryKeys } from "./queryKeys";

export function useOrganizations(search: string) {
  return useQuery({
    queryKey: queryKeys.organizations(search),
    queryFn: async () => {
      let query = supabase
        .from("organizations")
        .select("*")
        .is("deleted_at", null)
        .order("name", { ascending: true });

      if (search.trim()) {
        query = query.ilike("name", `%${search.trim()}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Organization[];
    },
  });
}

export function useOrganization(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.organization(id ?? ""),
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("organizations")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as Organization;
    },
  });
}

export type OrganizationInput = Pick<
  Organization,
  "name" | "cnpj" | "type" | "units_count" | "stores_count" | "city" | "state" | "address" | "website" | "segment" | "brand_network"
>;

export function useCreateOrganization() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<OrganizationInput>) => {
      const { data, error } = await supabase
        .from("organizations")
        .insert(input)
        .select("*")
        .single();
      if (error) throw error;
      return data as Organization;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
    },
  });
}

export function useUpdateOrganization(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<OrganizationInput>) => {
      const { data, error } = await supabase
        .from("organizations")
        .update(input)
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data as Organization;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.organization(id) });
    },
  });
}
