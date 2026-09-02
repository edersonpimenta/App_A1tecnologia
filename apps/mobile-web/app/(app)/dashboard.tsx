import React from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { calculateGoalProgress, calculateSlaStatus } from "@crm-antena1/core";
import { Badge, Card, ProgressBar, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { usePipelineKpis } from "../../src/api/deals";
import { useGoalActuals, useGoalsForMonth } from "../../src/api/goals";
import { useRecentAutomationRuns } from "../../src/api/automations";
import { useConversations } from "../../src/api/inbox";
import { useSession } from "../../src/lib/SessionProvider";
import {
  AUTOMATION_RUN_STATUS_LABELS,
  formatCurrencyBRL,
  formatReferenceMonth,
  getCurrentReferenceMonth,
} from "../../src/lib/formatters";

function KpiTile({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <Card style={{ flex: 1, gap: spacing.xs, minWidth: 140 }}>
      <Text style={{ color: colors.textMuted, fontSize: 12 }}>{label}</Text>
      <Text style={{ color: colors.text, fontWeight: "700", fontSize: 18 }}>{value}</Text>
    </Card>
  );
}

export default function DashboardScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { profile } = useSession();
  const month = getCurrentReferenceMonth();

  const { data: kpis, isLoading: loadingKpis } = usePipelineKpis();
  const { data: goals } = useGoalsForMonth(month);
  const { data: actuals } = useGoalActuals(profile?.id, month);
  const { data: overdueConversations } = useConversations({ status: "novo" });
  const { data: recentRuns } = useRecentAutomationRuns(5);

  const myGoal = (goals ?? []).find((g) => g.owner_id === profile?.id);
  const progress = calculateGoalProgress(
    {
      target_value: myGoal?.target_value ?? null,
      target_deals_count: myGoal?.target_deals_count ?? null,
      target_activities_count: myGoal?.target_activities_count ?? null,
    },
    actuals ?? { value: 0, dealsCount: 0, activitiesCount: 0 },
  );

  const slaEstouradoCount = (overdueConversations ?? []).filter(
    (c) => calculateSlaStatus(c) === "estourado",
  ).length;

  return (
    <Screen scroll>
      <View style={{ gap: spacing.md }}>
        <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>
          Visão geral · {formatReferenceMonth(month)}
        </Text>

        {loadingKpis || !kpis ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.md }} />
        ) : (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
            <KpiTile label="Pipeline aberto" value={`${kpis.openCount} · ${formatCurrencyBRL(kpis.openValue)}`} />
            <KpiTile
              label="Ganhos no mês"
              value={`${kpis.wonThisMonthCount} · ${formatCurrencyBRL(kpis.wonThisMonthValue)}`}
            />
            <KpiTile label="Perdidos no mês" value={String(kpis.lostThisMonthCount)} />
            <Card style={{ flex: 1, gap: spacing.xs, minWidth: 140 }} onPress={() => router.push("/inbox")}>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>SLA estourado</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}>
                <Text style={{ color: colors.text, fontWeight: "700", fontSize: 18 }}>{slaEstouradoCount}</Text>
                {slaEstouradoCount > 0 ? <Badge label="Ver caixa de entrada" tone="danger" /> : null}
              </View>
            </Card>
          </View>
        )}

        <Card style={{ gap: spacing.sm }} onPress={() => router.push("/metas")}>
          <Text style={{ color: colors.text, fontWeight: "700" }}>Minha meta do mês</Text>
          <ProgressBar
            label="Valor ganho"
            percentage={progress.value.percentage}
            valueLabel={`${formatCurrencyBRL(actuals?.value ?? 0)} de ${myGoal?.target_value ? formatCurrencyBRL(myGoal.target_value) : "—"}`}
          />
          <ProgressBar
            label="Negócios ganhos"
            percentage={progress.dealsCount.percentage}
            valueLabel={`${actuals?.dealsCount ?? 0} de ${myGoal?.target_deals_count ?? "—"}`}
          />
          <ProgressBar
            label="Atividades concluídas"
            percentage={progress.activitiesCount.percentage}
            valueLabel={`${actuals?.activitiesCount ?? 0} de ${myGoal?.target_activities_count ?? "—"}`}
          />
        </Card>

        <View style={{ gap: spacing.sm }}>
          <Text style={{ color: colors.text, fontWeight: "700" }}>Últimas automações disparadas</Text>
          {(recentRuns ?? []).length === 0 ? (
            <Text style={{ color: colors.textMuted }}>Nenhuma automação disparou ainda.</Text>
          ) : (
            (recentRuns ?? []).map((run) => (
              <Card
                key={run.id}
                style={{ gap: spacing.xs }}
                onPress={() => router.push(`/automacoes/${run.automation_id}`)}
              >
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={{ color: colors.text }}>{run.automation_name}</Text>
                  <Badge
                    label={AUTOMATION_RUN_STATUS_LABELS[run.status] ?? run.status}
                    tone={run.status === "sucesso" ? "success" : run.status === "erro" ? "danger" : "neutral"}
                  />
                </View>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  {new Date(run.ran_at).toLocaleString("pt-BR")}
                </Text>
              </Card>
            ))
          )}
        </View>
      </View>
    </Screen>
  );
}
