import React, { useEffect, useMemo } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Button, ChipSelect, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { usePipelines } from "../../../src/api/pipelines";
import { useDeals, type DealWithOrganization } from "../../../src/api/deals";
import { usePipelineStore } from "../../../src/store/pipelineStore";
import { DealCard } from "../../../src/components/DealCard";
import { formatCurrencyBRL } from "../../../src/lib/formatters";

export default function PipelineScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { data: pipelines, isLoading: loadingPipelines } = usePipelines();
  const { selectedPipelineId, setSelectedPipelineId } = usePipelineStore();

  useEffect(() => {
    if (!selectedPipelineId && pipelines && pipelines.length > 0) {
      setSelectedPipelineId(pipelines[0].id);
    }
  }, [pipelines, selectedPipelineId, setSelectedPipelineId]);

  const pipeline = useMemo(
    () => pipelines?.find((p) => p.id === selectedPipelineId) ?? pipelines?.[0],
    [pipelines, selectedPipelineId],
  );

  const { data: deals, isLoading: loadingDeals } = useDeals(pipeline?.id);

  const dealsByStage = useMemo(() => {
    const map = new Map<string, DealWithOrganization[]>();
    for (const stage of pipeline?.stages ?? []) map.set(stage.id, []);
    for (const deal of deals ?? []) {
      map.get(deal.stage_id)?.push(deal);
    }
    return map;
  }, [deals, pipeline]);

  if (loadingPipelines || !pipeline) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  const totalValue = (deals ?? []).reduce((sum, d) => sum + (d.estimated_value ?? 0), 0);

  return (
    <Screen padded={false}>
      <View style={{ padding: spacing.md, gap: spacing.sm }}>
        {(pipelines ?? []).length > 1 ? (
          <ChipSelect
            options={(pipelines ?? []).map((p) => ({ value: p.id, label: p.name }))}
            value={pipeline.id}
            onChange={setSelectedPipelineId}
          />
        ) : null}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: colors.text, fontWeight: "700" }}>
            {(deals ?? []).length} negócios · {formatCurrencyBRL(totalValue)}
          </Text>
          <Button label="+ Negócio" onPress={() => router.push({ pathname: "/negocio/novo", params: { pipelineId: pipeline.id } })} />
        </View>
      </View>

      {loadingDeals ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", gap: spacing.md, padding: spacing.md, paddingTop: 0 }}>
            {pipeline.stages.map((stage) => {
              const stageDeals = dealsByStage.get(stage.id) ?? [];
              const stageTotal = stageDeals.reduce((sum, d) => sum + (d.estimated_value ?? 0), 0);
              return (
                <View key={stage.id} style={{ width: 280, gap: spacing.sm }}>
                  <View
                    style={{
                      borderLeftWidth: 4,
                      borderLeftColor: stage.color,
                      paddingLeft: spacing.sm,
                    }}
                  >
                    <Text style={{ color: colors.text, fontWeight: "700" }}>{stage.name}</Text>
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                      {stageDeals.length} · {formatCurrencyBRL(stageTotal)}
                    </Text>
                  </View>
                  <ScrollView style={{ maxHeight: "100%" }} contentContainerStyle={{ gap: spacing.sm }}>
                    {stageDeals.map((deal) => (
                      <DealCard key={deal.id} deal={deal} stage={stage} stages={pipeline.stages} />
                    ))}
                  </ScrollView>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}
