import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { calculateProposalTotals, type Proposal, type ProposalProduct, type ProposalStatus } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";
import type { DealProductWithProduct } from "./dealProducts";

function isRecurringCategory(category: string): boolean {
  return category.toLowerCase().includes("recor");
}

export function useProposalsByDeal(dealId: string | undefined) {
  return useQuery({
    queryKey: ["proposals", "by-deal", dealId ?? ""],
    enabled: !!dealId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("proposals")
        .select("*")
        .eq("deal_id", dealId)
        .is("deleted_at", null)
        .order("version", { ascending: false });
      if (error) throw error;
      return data as Proposal[];
    },
  });
}

export function useProposal(id: string | undefined) {
  return useQuery({
    queryKey: ["proposals", "detail", id ?? ""],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("proposals").select("*").eq("id", id).single();
      if (error) throw error;
      return data as Proposal;
    },
  });
}

export function useProposalProducts(proposalId: string | undefined) {
  return useQuery({
    queryKey: ["proposal_products", proposalId ?? ""],
    enabled: !!proposalId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("proposal_products")
        .select("*")
        .eq("proposal_id", proposalId)
        .order("created_at");
      if (error) throw error;
      return data as ProposalProduct[];
    },
  });
}

/** Cria uma nova versão da proposta, fotografando os deal_products atuais
 * do negócio (seção 5.5 do briefing — "controle de versões"). */
export function useCreateProposalVersion(dealId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { dealProducts: DealProductWithProduct[]; discountPct: number; scope: string | null }) => {
      const { data: existing } = await supabase
        .from("proposals")
        .select("version")
        .eq("deal_id", dealId)
        .order("version", { ascending: false })
        .limit(1);
      const nextVersion = (existing?.[0]?.version ?? 0) + 1;

      const totals = calculateProposalTotals(
        params.dealProducts.map((dp) => ({
          quantity: dp.quantity,
          unitPrice: dp.unit_price_override ?? dp.product.unit_price,
          unitCost: dp.product.unit_cost,
          isRecurring: isRecurringCategory(dp.product.category),
        })),
        params.discountPct,
      );

      const { data: proposal, error } = await supabase
        .from("proposals")
        .insert({
          deal_id: dealId,
          version: nextVersion,
          status: "rascunho",
          scope: params.scope,
          capex_value: totals.capexValue,
          opex_value: totals.opexValue,
          discount_pct: params.discountPct,
          margin_pct: totals.marginPct,
        })
        .select("*")
        .single();
      if (error) throw error;

      if (params.dealProducts.length > 0) {
        const { error: itemsError } = await supabase.from("proposal_products").insert(
          params.dealProducts.map((dp) => ({
            proposal_id: proposal.id,
            product_id: dp.product_id,
            product_name: dp.product.name,
            category: dp.product.category,
            quantity: dp.quantity,
            unit_price: dp.unit_price_override ?? dp.product.unit_price,
            unit_cost: dp.product.unit_cost,
          })),
        );
        if (itemsError) throw itemsError;
      }

      return proposal as Proposal;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proposals", "by-deal", dealId] });
    },
  });
}

export function useUpdateProposalStatus(id: string, dealId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (status: ProposalStatus) => {
      const patch: Record<string, unknown> = { status };
      if (status === "enviada") patch.sent_at = new Date().toISOString();
      const { error } = await supabase.from("proposals").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proposals", "detail", id] });
      queryClient.invalidateQueries({ queryKey: ["proposals", "by-deal", dealId] });
    },
  });
}

export function useUpdateProposalSettings(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (patch: {
      discount_pct?: number;
      scope?: string | null;
      valid_until?: string | null;
      include_architecture_comparison?: boolean;
    }) => {
      const { error } = await supabase.from("proposals").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["proposals", "detail", id] }),
  });
}

export function useProposalViewCount(proposalId: string | undefined) {
  return useQuery({
    queryKey: ["proposal_views", "count", proposalId ?? ""],
    enabled: !!proposalId,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("proposal_views")
        .select("*", { count: "exact", head: true })
        .eq("proposal_id", proposalId);
      if (error) throw error;
      return count ?? 0;
    },
  });
}
