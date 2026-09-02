import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { DealProduct, Product } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";

export interface DealProductWithProduct extends DealProduct {
  product: Product;
}

/** Produtos vinculados ao negócio — base para montar uma proposta.
 * Online-only (catálogo/precificação é atividade de escritório). */
export function useDealProducts(dealId: string | undefined) {
  return useQuery({
    queryKey: ["deal_products", dealId ?? ""],
    enabled: !!dealId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("deal_products")
        .select("*, product:products(*)")
        .eq("deal_id", dealId)
        .order("created_at");
      if (error) throw error;
      return data as unknown as DealProductWithProduct[];
    },
  });
}

export function useAddDealProduct(dealId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ productId, quantity }: { productId: string; quantity: number }) => {
      const { error } = await supabase
        .from("deal_products")
        .insert({ deal_id: dealId, product_id: productId, quantity });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["deal_products", dealId] }),
  });
}

export function useUpdateDealProduct(dealId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      quantity,
      unitPriceOverride,
    }: {
      id: string;
      quantity?: number;
      unitPriceOverride?: number | null;
    }) => {
      const patch: Record<string, unknown> = {};
      if (quantity !== undefined) patch.quantity = quantity;
      if (unitPriceOverride !== undefined) patch.unit_price_override = unitPriceOverride;
      const { error } = await supabase.from("deal_products").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["deal_products", dealId] }),
  });
}

export function useRemoveDealProduct(dealId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("deal_products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["deal_products", dealId] }),
  });
}
