import React from "react";
import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import type { AutomationRunStatus } from "@crm-antena1/core";
import { Badge, Button, Card, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { useAutomation, useAutomationRuns, useUpdateAutomation } from "../../../src/api/automations";
import { AutomationForm, type AutomationFormValues } from "../../../src/components/AutomationForm";
import { AUTOMATION_RUN_STATUS_LABELS } from "../../../src/lib/formatters";

const RUN_STATUS_TONE: Record<AutomationRunStatus, "success" | "danger" | "neutral"> = {
  sucesso: "success",
  erro: "danger",
  ignorado: "neutral",
};

export default function AutomacaoDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { data: automation, isLoading } = useAutomation(id);
  const { data: runs } = useAutomationRuns(id);
  const { mutateAsync: updateAutomation, isPending } = useUpdateAutomation(id ?? "");

  if (isLoading || !automation) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  async function handleSubmit(values: AutomationFormValues) {
    await updateAutomation({
      name: values.name,
      trigger_type: values.triggerType,
      condition: values.condition,
      actions: values.actions,
    });
  }

  return (
    <Screen scroll>
      <View style={{ gap: spacing.md }}>
        <Button
          label={automation.active ? "Desativar automação" : "Ativar automação"}
          variant={automation.active ? "danger" : "primary"}
          onPress={() => updateAutomation({ active: !automation.active })}
          disabled={isPending}
        />

        <AutomationForm
          initial={{
            name: automation.name,
            triggerType: automation.trigger_type,
            condition: automation.condition,
            actions: automation.actions,
          }}
          onSubmit={handleSubmit}
          submitLabel="Salvar alterações"
          submitting={isPending}
        />

        <View style={{ gap: spacing.sm }}>
          <Text style={{ color: colors.text, fontWeight: "700" }}>Últimas execuções</Text>
          <FlatList
            data={runs ?? []}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            contentContainerStyle={{ gap: spacing.sm }}
            ListEmptyComponent={
              <Text style={{ color: colors.textMuted }}>Ainda não disparou nenhuma vez.</Text>
            }
            renderItem={({ item }) => (
              <Card style={{ gap: spacing.xs }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Badge label={AUTOMATION_RUN_STATUS_LABELS[item.status] ?? item.status} tone={RUN_STATUS_TONE[item.status]} />
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    {new Date(item.ran_at).toLocaleString("pt-BR")}
                  </Text>
                </View>
                {item.error_message ? (
                  <Text style={{ color: colors.danger, fontSize: 12 }}>{item.error_message}</Text>
                ) : null}
              </Card>
            )}
          />
        </View>
      </View>
    </Screen>
  );
}
