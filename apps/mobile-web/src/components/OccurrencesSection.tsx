import React, { useState } from "react";
import { Text, View } from "react-native";
import { Badge, Button, Card, Input, spacing, useTheme } from "@crm-antena1/ui";
import { useCreateOccurrence, useOccurrences, useResolveOccurrence } from "../api/occurrences";
import { useSession } from "../lib/SessionProvider";
import { formatDateBR } from "../lib/formatters";

interface OccurrencesSectionProps {
  projectId: string;
}

export function OccurrencesSection({ projectId }: OccurrencesSectionProps) {
  const { colors } = useTheme();
  const { profile } = useSession();
  const { data: occurrences } = useOccurrences(projectId);
  const { mutate: createOccurrence, isPending } = useCreateOccurrence(projectId);
  const { mutate: resolveOccurrence } = useResolveOccurrence(projectId);
  const [description, setDescription] = useState("");

  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Ocorrências e pendências</Text>

      <Card style={{ gap: spacing.sm }}>
        <Input placeholder="Descreva a ocorrência/pendência..." value={description} onChangeText={setDescription} />
        <Button
          label="Registrar ocorrência"
          loading={isPending}
          onPress={() => {
            if (!description.trim()) return;
            createOccurrence({ description: description.trim(), dueDate: null, createdBy: profile?.id ?? null });
            setDescription("");
          }}
        />
      </Card>

      {(occurrences ?? []).map((occurrence) => (
        <Card key={occurrence.id}>
          <Text style={{ color: colors.text }}>{occurrence.description}</Text>
          <View style={{ flexDirection: "row", gap: spacing.sm, alignItems: "center" }}>
            {occurrence.resolved_at ? (
              <Badge label={`Resolvida em ${formatDateBR(occurrence.resolved_at)}`} tone="success" />
            ) : (
              <Badge label="Pendente" tone="warning" />
            )}
          </View>
          {!occurrence.resolved_at ? (
            <Button label="Marcar como resolvida" variant="secondary" onPress={() => resolveOccurrence(occurrence.id)} />
          ) : null}
        </Card>
      ))}
    </View>
  );
}
