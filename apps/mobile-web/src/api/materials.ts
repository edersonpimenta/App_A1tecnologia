import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { MaterialConsumed, MaterialPlanned, Product } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";

export interface MaterialPlannedWithProduct extends MaterialPlanned {
  product: Product;
}
export interface MaterialConsumedWithProduct extends MaterialConsumed {
  product: Product;
}

export function useMaterialsPlanned(projectId: string | undefined) {
  return useQuery({
    queryKey: ["materials_planned", projectId ?? ""],
    enabled: !!projectId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("materials_planned")
        .select("*, product:products(*)")
        .eq("implementation_project_id", projectId);
      if (error) throw error;
      return data as unknown as MaterialPlannedWithProduct[];
    },
  });
}

export function useMaterialsConsumed(projectId: string | undefined) {
  return useQuery({
    queryKey: ["materials_consumed", projectId ?? ""],
    enabled: !!projectId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("materials_consumed")
        .select("*, product:products(*)")
        .eq("implementation_project_id", projectId);
      if (error) throw error;
      return data as unknown as MaterialConsumedWithProduct[];
    },
  });
}

export function useAddMaterialPlanned(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ productId, quantity }: { productId: string; quantity: number }) => {
      const { error } = await supabase
        .from("materials_planned")
        .insert({ implementation_project_id: projectId, product_id: productId, quantity_planned: quantity });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["materials_planned", projectId] }),
  });
}

export function useAddMaterialConsumed(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      productId,
      quantity,
      recordedBy,
    }: {
      productId: string;
      quantity: number;
      recordedBy: string | null;
    }) => {
      const { error } = await supabase.from("materials_consumed").insert({
        implementation_project_id: projectId,
        product_id: productId,
        quantity_consumed: quantity,
        recorded_by: recordedBy,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["materials_consumed", projectId] }),
  });
}
