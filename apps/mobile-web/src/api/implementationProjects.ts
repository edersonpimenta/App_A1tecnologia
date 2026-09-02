import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ImplementationProject, ImplementationStage } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";

/**
 * Pós-venda/implantação — online-only (mesma categoria de proposals/
 * products: negócio já ganho, trabalho de escritório/coordenação; o
 * checklist de instalação em campo é que de fato precisaria de offline —
 * ver limitação documentada no README).
 */
export function useImplementationProjectByDeal(dealId: string | undefined) {
  return useQuery({
    queryKey: ["implementation_projects", "by-deal", dealId ?? ""],
    enabled: !!dealId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("implementation_projects")
        .select("*")
        .eq("deal_id", dealId)
        .is("deleted_at", null)
        .maybeSingle();
      if (error) throw error;
      return data as ImplementationProject | null;
    },
  });
}

export function useImplementationProject(id: string | undefined) {
  return useQuery({
    queryKey: ["implementation_projects", "detail", id ?? ""],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("implementation_projects")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as ImplementationProject;
    },
  });
}

export function useUpdateImplementationProject(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (patch: {
      stage?: ImplementationStage;
      scope?: string | null;
      planned_end_date?: string | null;
      technical_owner_id?: string | null;
    }) => {
      const { error } = await supabase.from("implementation_projects").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["implementation_projects"] }),
  });
}
