import React, { useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Badge, Card, ChipSelect, spacing, useTheme } from "@crm-antena1/ui";
import type { PipelineStage } from "@crm-antena1/core";
import type { DealWithOrganization } from "../api/deals";
import { useMoveDealStage } from "../api/deals";
import { formatCurrencyBRL } from "../lib/formatters";

interface DealCardProps {
  deal: DealWithOrganization;
  stage: PipelineStage;
  stages: PipelineStage[];
}

function daysInStage(stageEnteredAt: string): number {
  const ms = Date.now() - new Date(stageEnteredAt).getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

export function DealCard({ deal, stage, stages }: DealCardProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const { mutate: moveStage } = useMoveDealStage(deal.pipeline_id);
  const [movingOpen, setMovingOpen] = useState(false);

  const days = daysInStage(deal.stage_entered_at);
  const isCooling = !!stage.max_days_in_stage && days > stage.max_days_in_stage;

  return (
    <Card
      style={isCooling ? { borderColor: colors.danger, borderWidth: 1.5 } : undefined}
      onPress={() => router.push(`/negocio/${deal.id}`)}
    >
      <Text style={{ color: colors.text, fontWeight: "700" }}>{deal.title}</Text>
      <Text style={{ color: colors.textMuted }}>{deal.organization?.name ?? "—"}</Text>
      <Text style={{ color: colors.primary, fontWeight: "600" }}>
        {formatCurrencyBRL(deal.estimated_value)}
      </Text>
      <View style={{ flexDirection: "row", gap: spacing.xs, flexWrap: "wrap" }}>
        {deal.organization?.units_count ? (
          <Badge label={`${deal.organization.units_count} UHs`} tone="neutral" />
        ) : null}
        <Badge label={`${days}d no estágio`} tone={isCooling ? "danger" : "neutral"} />
        {isCooling ? <Badge label="Esfriando" tone="danger" /> : null}
      </View>

      <Text
        style={{ color: colors.accent, fontSize: 12, fontWeight: "600" }}
        onPress={(e) => {
          e.stopPropagation();
          setMovingOpen((prev) => !prev);
        }}
      >
        {movingOpen ? "Cancelar" : "Mover para outro estágio ▾"}
      </Text>

      {movingOpen ? (
        <ChipSelect
          options={stages.map((s) => ({ value: s.id, label: s.name }))}
          value={stage.id}
          onChange={(stageId) => {
            setMovingOpen(false);
            if (stageId !== stage.id) moveStage({ dealId: deal.id, stageId });
          }}
        />
      ) : null}
    </Card>
  );
}
