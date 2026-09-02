import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  Automation,
  AutomationAction,
  AutomationCondition,
  AutomationRun,
  AutomationTriggerType,
} from "@crm-antena1/core";
import { supabase } from "../lib/supabase";

/**
 * Configuração de automações — online-only, admin-only para escrita (RLS).
 * A execução de verdade roda no Postgres (evaluate_automation_condition /
 * run_automation_actions, migration 0015) — esta camada só lê/escreve a
 * configuração e o log de execuções.
 */
export function useAutomations() {
  return useQuery({
    queryKey: ["automations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("automations")
        .select("*")
        .is("deleted_at", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Automation[];
    },
  });
}

export function useAutomation(id: string | undefined) {
  return useQuery({
    queryKey: ["automations", "detail", id ?? ""],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("automations").select("*").eq("id", id).single();
      if (error) throw error;
      return data as Automation;
    },
  });
}

export interface AutomationInput {
  name: string;
  triggerType: AutomationTriggerType;
  condition: AutomationCondition;
  actions: AutomationAction[];
  createdBy: string | null;
}

export function useCreateAutomation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: AutomationInput) => {
      const { data, error } = await supabase
        .from("automations")
        .insert({
          name: input.name,
          trigger_type: input.triggerType,
          condition: input.condition,
          actions: input.actions,
          created_by: input.createdBy,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data as Automation;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["automations"] }),
  });
}

export function useUpdateAutomation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      patch: Partial<{
        name: string;
        trigger_type: AutomationTriggerType;
        condition: AutomationCondition;
        actions: AutomationAction[];
        active: boolean;
      }>,
    ) => {
      const { error } = await supabase.from("automations").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["automations"] }),
  });
}

export interface AutomationRunWithName extends AutomationRun {
  automation_name: string;
}

/** Últimas execuções de qualquer automação — usado no dashboard. */
export function useRecentAutomationRuns(limit = 5) {
  return useQuery({
    queryKey: ["automation_runs", "recent", limit],
    queryFn: async (): Promise<AutomationRunWithName[]> => {
      const { data: runs, error } = await supabase
        .from("automation_runs")
        .select("*")
        .order("ran_at", { ascending: false })
        .limit(limit);
      if (error) throw error;

      const automationIds = [...new Set((runs ?? []).map((r) => r.automation_id))];
      if (automationIds.length === 0) return [];

      const { data: automations, error: automationsError } = await supabase
        .from("automations")
        .select("id, name")
        .in("id", automationIds);
      if (automationsError) throw automationsError;

      const nameById = new Map((automations ?? []).map((a) => [a.id, a.name as string]));
      return (runs as AutomationRun[]).map((run) => ({
        ...run,
        automation_name: nameById.get(run.automation_id) ?? "Automação removida",
      }));
    },
  });
}

export function useAutomationRuns(automationId: string | undefined) {
  return useQuery({
    queryKey: ["automation_runs", automationId ?? ""],
    enabled: !!automationId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("automation_runs")
        .select("*")
        .eq("automation_id", automationId)
        .order("ran_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as AutomationRun[];
    },
  });
}
