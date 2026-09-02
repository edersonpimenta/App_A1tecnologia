import React, { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { calculateGoalProgress } from "@crm-antena1/core";
import type { Goal, Profile } from "@crm-antena1/core";
import { Button, Card, Input, ProgressBar, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { useGoalActuals, useGoalsForMonth, useUpsertGoal } from "../../src/api/goals";
import { useProfiles } from "../../src/api/profiles";
import { useSession } from "../../src/lib/SessionProvider";
import { formatCurrencyBRL, formatReferenceMonth, getCurrentReferenceMonth } from "../../src/lib/formatters";

function shiftMonth(referenceMonth: string, delta: number): string {
  const [year, month] = referenceMonth.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

function GoalCard({
  profile,
  month,
  goal,
  isAdmin,
}: {
  profile: Profile;
  month: string;
  goal: Goal | undefined;
  isAdmin: boolean;
}) {
  const { colors } = useTheme();
  const { data: actuals } = useGoalActuals(profile.id, month);
  const { mutateAsync: upsertGoal, isPending } = useUpsertGoal();
  const { profile: currentProfile } = useSession();

  const [targetValue, setTargetValue] = useState(goal?.target_value != null ? String(goal.target_value) : "");
  const [targetDeals, setTargetDeals] = useState(
    goal?.target_deals_count != null ? String(goal.target_deals_count) : "",
  );
  const [targetActivities, setTargetActivities] = useState(
    goal?.target_activities_count != null ? String(goal.target_activities_count) : "",
  );

  const progress = calculateGoalProgress(
    {
      target_value: goal?.target_value ?? null,
      target_deals_count: goal?.target_deals_count ?? null,
      target_activities_count: goal?.target_activities_count ?? null,
    },
    actuals ?? { value: 0, dealsCount: 0, activitiesCount: 0 },
  );

  async function handleSave() {
    await upsertGoal({
      ownerId: profile.id,
      referenceMonth: month,
      targetValue: targetValue.trim() ? Number(targetValue.trim()) : null,
      targetDealsCount: targetDeals.trim() ? Number(targetDeals.trim()) : null,
      targetActivitiesCount: targetActivities.trim() ? Number(targetActivities.trim()) : null,
      createdBy: currentProfile?.id ?? null,
    });
  }

  return (
    <Card style={{ gap: spacing.sm }}>
      <Text style={{ color: colors.text, fontWeight: "700" }}>{profile.full_name}</Text>
      <ProgressBar
        label="Valor ganho"
        percentage={progress.value.percentage}
        valueLabel={`${formatCurrencyBRL(actuals?.value ?? 0)} de ${goal?.target_value ? formatCurrencyBRL(goal.target_value) : "—"}`}
      />
      <ProgressBar
        label="Negócios ganhos"
        percentage={progress.dealsCount.percentage}
        valueLabel={`${actuals?.dealsCount ?? 0} de ${goal?.target_deals_count ?? "—"}`}
      />
      <ProgressBar
        label="Atividades concluídas"
        percentage={progress.activitiesCount.percentage}
        valueLabel={`${actuals?.activitiesCount ?? 0} de ${goal?.target_activities_count ?? "—"}`}
      />

      {isAdmin ? (
        <View style={{ gap: spacing.xs, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm }}>
          <Input label="Meta de valor (R$)" value={targetValue} onChangeText={setTargetValue} keyboardType="numeric" />
          <Input label="Meta de negócios ganhos" value={targetDeals} onChangeText={setTargetDeals} keyboardType="numeric" />
          <Input
            label="Meta de atividades concluídas"
            value={targetActivities}
            onChangeText={setTargetActivities}
            keyboardType="numeric"
          />
          <Button label="Salvar meta" onPress={handleSave} disabled={isPending} />
        </View>
      ) : null}
    </Card>
  );
}

export default function MetasScreen() {
  const { colors } = useTheme();
  const { profile } = useSession();
  const isAdmin = profile?.role === "admin_gestor";
  const [month, setMonth] = useState(getCurrentReferenceMonth());

  const { data: profiles, isLoading: loadingProfiles } = useProfiles();
  const { data: goals, isLoading: loadingGoals } = useGoalsForMonth(month);

  const visibleProfiles = isAdmin ? (profiles ?? []) : (profiles ?? []).filter((p) => p.id === profile?.id);

  return (
    <Screen scroll>
      <View style={{ gap: spacing.md }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Button label="◀" variant="secondary" onPress={() => setMonth((m) => shiftMonth(m, -1))} />
          <Text style={{ color: colors.text, fontWeight: "700", textTransform: "capitalize" }}>
            {formatReferenceMonth(month)}
          </Text>
          <Button label="▶" variant="secondary" onPress={() => setMonth((m) => shiftMonth(m, 1))} />
        </View>

        {loadingProfiles || loadingGoals ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
        ) : (
          visibleProfiles.map((p) => (
            <GoalCard
              key={p.id}
              profile={p}
              month={month}
              goal={(goals ?? []).find((g) => g.owner_id === p.id)}
              isAdmin={isAdmin}
            />
          ))
        )}
      </View>
    </Screen>
  );
}
