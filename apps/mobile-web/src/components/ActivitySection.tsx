import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button, Card, ChipSelect, Input, spacing, useTheme } from "@crm-antena1/ui";
import type { ActivityType } from "@crm-antena1/core";
import { useActivities, useCompleteActivity, useCreateActivity } from "../api/activities";
import { useSession } from "../lib/SessionProvider";
import { ACTIVITY_TYPE_LABELS, formatDateBR } from "../lib/formatters";

const TYPE_OPTIONS = (Object.entries(ACTIVITY_TYPE_LABELS) as [ActivityType, string][]).map(
  ([value, label]) => ({ value, label }),
);

interface ActivitySectionProps {
  dealId?: string;
  organizationId?: string;
}

export function ActivitySection({ dealId, organizationId }: ActivitySectionProps) {
  const { colors } = useTheme();
  const { profile } = useSession();
  const { data: activities } = useActivities({ dealId, organizationId });
  const { mutate: createActivity, isPending: creating } = useCreateActivity();
  const { mutate: completeActivity } = useCompleteActivity();

  const [type, setType] = useState<ActivityType>("tarefa");
  const [notes, setNotes] = useState("");

  function handleAdd() {
    if (!profile) return;
    createActivity(
      {
        type,
        deal_id: dealId ?? null,
        organization_id: organizationId ?? null,
        owner_id: profile.id,
        notes: notes.trim() || null,
        due_at: new Date().toISOString(),
      },
      { onSuccess: () => setNotes("") },
    );
  }

  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Atividades</Text>

      <Card style={{ gap: spacing.sm }}>
        <ChipSelect options={TYPE_OPTIONS} value={type} onChange={setType} />
        <Input placeholder="O que foi feito / a fazer?" value={notes} onChangeText={setNotes} />
        <Button label="Registrar atividade" onPress={handleAdd} loading={creating} />
      </Card>

      {(activities ?? []).length === 0 ? (
        <Text style={{ color: colors.textMuted }}>Nenhuma atividade registrada ainda.</Text>
      ) : (
        (activities ?? []).map((activity) => (
          <Card key={activity.id}>
            <Text style={{ color: colors.text, fontWeight: "600" }}>
              {ACTIVITY_TYPE_LABELS[activity.type] ?? activity.type}
              {activity.completed_at ? " · concluída" : ""}
            </Text>
            {activity.notes ? <Text style={{ color: colors.text }}>{activity.notes}</Text> : null}
            {activity.outcome ? (
              <Text style={{ color: colors.textMuted }}>{activity.outcome}</Text>
            ) : null}
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              {formatDateBR(activity.due_at ?? activity.created_at)}
            </Text>
            {!activity.completed_at ? (
              <Button
                label="Marcar como concluída"
                variant="secondary"
                onPress={() => completeActivity({ id: activity.id })}
              />
            ) : null}
          </Card>
        ))
      )}
    </View>
  );
}
