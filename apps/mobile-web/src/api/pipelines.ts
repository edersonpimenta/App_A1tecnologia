import { useQuery } from "@tanstack/react-query";
import type { Pipeline, PipelineStage } from "@crm-antena1/core";
import { localListRaw } from "../offline/offlineStore";
import { useDataVersion } from "../offline/useDataVersion";
import { queryKeys } from "./queryKeys";

export interface PipelineWithStages extends Pipeline {
  stages: PipelineStage[];
}

/** pipelines/pipeline_stages são cache local somente-leitura (ver src/offline/tables.ts). */
export function usePipelines() {
  const dataVersion = useDataVersion();
  return useQuery({
    queryKey: [...queryKeys.pipelines(), dataVersion],
    queryFn: async () => {
      const [pipelinesRows, stagesRows] = await Promise.all([
        localListRaw("pipelines", "archived = 0", [], "is_default DESC"),
        localListRaw("pipeline_stages", "", [], "position ASC"),
      ]);

      const pipelines = pipelinesRows as unknown as Pipeline[];
      const stages = stagesRows as unknown as PipelineStage[];

      const result: PipelineWithStages[] = pipelines.map((pipeline) => ({
        ...pipeline,
        stages: stages.filter((s) => s.pipeline_id === pipeline.id),
      }));

      return result;
    },
  });
}
