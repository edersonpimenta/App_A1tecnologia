import React, { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Badge, Button, Card, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { useCompleteActivity, useMyActivities } from "../../../src/api/activities";
import { useSession } from "../../../src/lib/SessionProvider";
import { ACTIVITY_TYPE_LABELS, formatDateBR } from "../../../src/lib/formatters";

export default function AtividadesScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { profile } = useSession();
  const [onlyPending, setOnlyPending] = useState(true);
  const { data: activities, isLoading } = useMyActivities(profile?.id, onlyPending);
  const { mutate: completeActivity } = useCompleteActivity();

  return (
    <Screen scroll>
      <View style={{ gap: spacing.md }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: colors.text, fontSize: 20, fontWeight: "700" }}>Minhas tarefas</Text>
          <Button
            label={onlyPending ? "Ver todas" : "Ver pendentes"}
            variant="secondary"
            onPress={() => setOnlyPending((v) => !v)}
          />
        </View>

        {isLoading ? <ActivityIndicator color={colors.primary} /> : null}

        {!isLoading && (activities ?? []).length === 0 ? (
          <Text style={{ color: colors.textMuted }}>
            {onlyPending ? "Nenhuma tarefa pendente. 🎉" : "Nenhuma atividade registrada ainda."}
          </Text>
        ) : null}

        {(activities ?? []).map((activity) => (
          <Card key={activity.id}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: colors.text, fontWeight: "700" }}>
                {ACTIVITY_TYPE_LABELS[activity.type] ?? activity.type}
              </Text>
              {activity.completed_at ? <Badge label="Concluída" tone="success" /> : null}
            </View>
            {activity.notes ? <Text style={{ color: colors.text }}>{activity.notes}</Text> : null}
            {activity.outcome ? (
              <Text style={{ color: colors.textMuted }}>{activity.outcome}</Text>
            ) : null}
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              {formatDateBR(activity.due_at ?? activity.created_at)}
            </Text>

            {activity.deal ? (
              <Text
                style={{ color: colors.primary, fontWeight: "600" }}
                onPress={() => router.push(`/negocio/${activity.deal!.id}`)}
              >
                Negócio: {activity.deal.title}
              </Text>
            ) : null}
            {activity.organization ? (
              <Text
                style={{ color: colors.primary, fontWeight: "600" }}
                onPress={() => router.push(`/contas/${activity.organization!.id}`)}
              >
                Organização: {activity.organization.name}
              </Text>
            ) : null}

            {!activity.completed_at ? (
              <Button
                label="Marcar como concluída"
                variant="secondary"
                onPress={() => completeActivity({ id: activity.id })}
              />
            ) : null}
          </Card>
        ))}
      </View>
    </Screen>
  );
}
