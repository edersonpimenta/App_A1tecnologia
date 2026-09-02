import { useQuery } from "@tanstack/react-query";
import type { Pipeline, PipelineStage } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";
import { queryKeys } from "./queryKeys";

export interface PipelineWithStages extends Pipeline {
  stages: PipelineStage[];
}

export function usePipelines() {
  return useQuery({
    queryKey: queryKeys.pipelines(),
    queryFn: async () => {
      const [{ data: pipelines, error: pipelinesError }, { data: stages, error: stagesError }] =
        await Promise.all([
          supabase
            .from("pipelines")
            .select("*")
            .eq("archived", false)
            .is("deleted_at", null)
            .order("is_default", { ascending: false }),
          supabase
            .from("pipeline_stages")
            .select("*")
            .is("deleted_at", null)
            .order("position", { ascending: true }),
        ]);

      if (pipelinesError) throw pipelinesError;
      if (stagesError) throw stagesError;

      const result: PipelineWithStages[] = (pipelines as Pipeline[]).map((pipeline) => ({
        ...pipeline,
        stages: (stages as PipelineStage[]).filter((s) => s.pipeline_id === pipeline.id),
      }));

      return result;
    },
  });
}
