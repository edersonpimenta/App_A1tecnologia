import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Deal, Goal, GoalActuals, PipelineStage } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";
import { localList, localListRaw } from "../offline/offlineStore";
import { useDataVersion } from "../offline/useDataVersion";

/** Metas mensais por usuário — configuração online-only, admin-only para escrita (RLS). */
export function useGoalsForMonth(referenceMonth: string) {
  return useQuery({
    queryKey: ["goals", referenceMonth],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("goals")
        .select("*")
        .eq("reference_month", referenceMonth);
      if (error) throw error;
      return data as Goal[];
    },
  });
}

export function useUpsertGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      ownerId: string;
      referenceMonth: string;
      targetValue: number | null;
      targetDealsCount: number | null;
      targetActivitiesCount: number | null;
      createdBy: string | null;
    }) => {
      const { error } = await supabase.from("goals").upsert(
        {
          owner_id: input.ownerId,
          reference_month: input.referenceMonth,
          target_value: input.targetValue,
          target_deals_count: input.targetDealsCount,
          target_activities_count: input.targetActivitiesCount,
          created_by: input.createdBy,
        },
        { onConflict: "owner_id,reference_month" },
      );
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["goals"] }),
  });
}

function nextMonth(referenceMonth: string): string {
  const [year, month] = referenceMonth.split("-").map(Number);
  return new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
}

/**
 * Realizado do mês a partir do cache local offline (deals/activities já
 * sincronizados) — consistente com o resto do app offline-first, e funciona
 * mesmo sem rede (só a configuração da meta em si, via useGoalsForMonth, é
 * online).
 */
export function useGoalActuals(ownerId: string | undefined, referenceMonth: string) {
  const dataVersion = useDataVersion();
  return useQuery({
    queryKey: ["goal-actuals", ownerId ?? "", referenceMonth, dataVersion],
    enabled: !!ownerId,
    queryFn: async (): Promise<GoalActuals> => {
      const monthEnd = nextMonth(referenceMonth);

      const [dealsRows, stagesRows, activitiesRows] = await Promise.all([
        localList(
          "deals",
          "owner_id = ? AND deleted_at IS NULL AND stage_entered_at >= ? AND stage_entered_at < ?",
          [ownerId as string, referenceMonth, monthEnd],
        ),
        localListRaw("pipeline_stages", "", []),
        localList(
          "activities",
          "owner_id = ? AND deleted_at IS NULL AND completed_at >= ? AND completed_at < ?",
          [ownerId as string, referenceMonth, monthEnd],
        ),
      ]);

      const wonStageIds = new Set(
        (stagesRows as unknown as PipelineStage[]).filter((s) => s.is_won).map((s) => s.id),
      );
      const wonDeals = (dealsRows as unknown as Deal[]).filter((d) => wonStageIds.has(d.stage_id));

      return {
        value: wonDeals.reduce((sum, d) => sum + (d.final_value ?? d.estimated_value ?? 0), 0),
        dealsCount: wonDeals.length,
        activitiesCount: activitiesRows.length,
      };
    },
  });
}
