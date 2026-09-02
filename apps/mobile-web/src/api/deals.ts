import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Contact, Deal, Organization } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";
import { localGet, localInsert, localList, localUpdate } from "../offline/offlineStore";
import { runFullSync } from "../offline/syncEngine";
import { useDataVersion } from "../offline/useDataVersion";
import { queryKeys } from "./queryKeys";

export interface DealWithOrganization extends Deal {
  organization: { name: string; units_count: number | null; city: string | null } | null;
}

async function attachOrganizations(deals: Deal[]): Promise<DealWithOrganization[]> {
  const orgIds = [...new Set(deals.map((d) => d.organization_id))];
  const orgs = await Promise.all(orgIds.map((id) => localGet("organizations", id)));
  const orgById = new Map(orgIds.map((id, i) => [id, orgs[i] as unknown as Organization | null]));

  return deals.map((deal) => {
    const org = orgById.get(deal.organization_id);
    return {
      ...deal,
      organization: org ? { name: org.name, units_count: org.units_count, city: org.city } : null,
    };
  });
}

/** Deals são local-first (ver src/offline/offlineStore.ts) — o join com a
 * organização é feito em JS a partir do cache local, sem round-trip à rede. */
export function useDeals(pipelineId: string | undefined) {
  const dataVersion = useDataVersion();
  return useQuery({
    queryKey: [...queryKeys.deals(pipelineId ?? ""), dataVersion],
    enabled: !!pipelineId,
    queryFn: async () => {
      const rows = (await localList("deals", "pipeline_id = ? AND deleted_at IS NULL", [
        pipelineId as string,
      ])) as unknown as Deal[];
      return attachOrganizations(rows);
    },
  });
}

export function useDealsByOrganization(organizationId: string | undefined) {
  const dataVersion = useDataVersion();
  return useQuery({
    queryKey: ["deals", "by-organization", organizationId ?? "", dataVersion],
    enabled: !!organizationId,
    queryFn: async () => {
      const rows = await localList("deals", "organization_id = ? AND deleted_at IS NULL", [
        organizationId as string,
      ]);
      return rows as unknown as Deal[];
    },
  });
}

export function useDeal(id: string | undefined) {
  const dataVersion = useDataVersion();
  return useQuery({
    queryKey: [...queryKeys.deal(id ?? ""), dataVersion],
    enabled: !!id,
    queryFn: async () => {
      const deal = (await localGet("deals", id as string)) as unknown as Deal | null;
      if (!deal) throw new Error("Negócio não encontrado localmente.");
      const [withOrg] = await attachOrganizations([deal]);
      return withOrg;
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
      const record = await localInsert(
        "deals",
        {},
        { ...input, stage_entered_at: new Date().toISOString(), tags: [] },
      );
      return record as unknown as Deal;
    },
    onSuccess: (deal) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.deals(deal.pipeline_id) });
      runFullSync();
    },
  });
}

export function useMoveDealStage(pipelineId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ dealId, stageId }: { dealId: string; stageId: string }) => {
      const record = await localUpdate("deals", dealId, {
        stage_id: stageId,
        stage_entered_at: new Date().toISOString(),
      });
      return record as unknown as Deal;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.deals(pipelineId) });
      runFullSync();
    },
  });
}

export function useUpdateDeal(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      input: Partial<DealInput> & { final_value?: number | null; lost_reason?: string | null },
    ) => {
      const record = await localUpdate("deals", id, input);
      return record as unknown as Deal;
    },
    onSuccess: (deal) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.deal(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.deals(deal.pipeline_id) });
      runFullSync();
    },
  });
}

// --- Contatos vinculados ao negócio (deal_contacts) --------------------------
// Fora do escopo offline da Fase 2: é uma relação de uso pontual (vincular um
// contato já existente), não um registro feito em campo sem sinal — segue
// direto no Supabase. Requer conectividade.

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
