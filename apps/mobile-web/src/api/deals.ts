import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Contact, Deal } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";
import { queryKeys } from "./queryKeys";

export interface DealWithOrganization extends Deal {
  organization: { name: string; units_count: number | null; city: string | null } | null;
}

export function useDeals(pipelineId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.deals(pipelineId ?? ""),
    enabled: !!pipelineId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("deals")
        .select("*, organization:organizations(name, units_count, city)")
        .eq("pipeline_id", pipelineId)
        .is("deleted_at", null)
        .order("stage_entered_at", { ascending: false });
      if (error) throw error;
      return data as unknown as DealWithOrganization[];
    },
  });
}

export function useDealsByOrganization(organizationId: string | undefined) {
  return useQuery({
    queryKey: ["deals", "by-organization", organizationId ?? ""],
    enabled: !!organizationId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("deals")
        .select("*")
        .eq("organization_id", organizationId)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Deal[];
    },
  });
}

export function useDeal(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.deal(id ?? ""),
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("deals")
        .select("*, organization:organizations(name, units_count, city)")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as unknown as DealWithOrganization;
    },
  });
}

export type DealInput = Pick<
  Deal,
  | "title"
  | "organization_id"
  | "pipeline_id"
  | "stage_id"
  | "estimated_value"
  | "expected_close_date"
  | "source"
  | "owner_id"
>;

export function useCreateDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<DealInput>) => {
      const { data, error } = await supabase.from("deals").insert(input).select("*").single();
      if (error) throw error;
      return data as Deal;
    },
    onSuccess: (deal) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.deals(deal.pipeline_id) });
    },
  });
}

export function useMoveDealStage(pipelineId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ dealId, stageId }: { dealId: string; stageId: string }) => {
      const { data, error } = await supabase
        .from("deals")
        .update({ stage_id: stageId })
        .eq("id", dealId)
        .select("*")
        .single();
      if (error) throw error;
      return data as Deal;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.deals(pipelineId) });
    },
  });
}

export function useUpdateDeal(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      input: Partial<DealInput> & { final_value?: number | null; lost_reason?: string | null },
    ) => {
      const { data, error } = await supabase
        .from("deals")
        .update(input)
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data as Deal;
    },
    onSuccess: (deal) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.deal(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.deals(deal.pipeline_id) });
    },
  });
}

export function useDealContacts(dealId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.dealContacts(dealId ?? ""),
    enabled: !!dealId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("deal_contacts")
        .select("contact:contacts(*)")
        .eq("deal_id", dealId);
      if (error) throw error;
      return (data as unknown as { contact: Contact }[]).map((row) => row.contact);
    },
  });
}

export function useLinkContactToDeal(dealId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (contactId: string) => {
      const { error } = await supabase
        .from("deal_contacts")
        .insert({ deal_id: dealId, contact_id: contactId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dealContacts(dealId) });
    },
  });
}
