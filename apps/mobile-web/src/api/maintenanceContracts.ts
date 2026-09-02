import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { MaintenanceContract, MaintenanceContractStatus } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";

export function useMaintenanceContract(projectId: string | undefined) {
  return useQuery({
    queryKey: ["maintenance_contracts", projectId ?? ""],
    enabled: !!projectId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("maintenance_contracts")
        .select("*")
        .eq("implementation_project_id", projectId)
        .maybeSingle();
      if (error) throw error;
      return data as MaintenanceContract | null;
    },
  });
}

export function useCreateMaintenanceContract(projectId: string, organizationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { startDate: string; renewalDate: string | null; recurringValue: number | null }) => {
      const { error } = await supabase.from("maintenance_contracts").insert({
        implementation_project_id: projectId,
        organization_id: organizationId,
        start_date: params.startDate,
        renewal_date: params.renewalDate,
        recurring_value: params.recurringValue,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["maintenance_contracts", projectId] }),
  });
}

export function useUpdateMaintenanceContractStatus(id: string, projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (status: MaintenanceContractStatus) => {
      const { error } = await supabase.from("maintenance_contracts").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["maintenance_contracts", projectId] }),
  });
}
