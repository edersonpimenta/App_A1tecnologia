import React from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Badge, Card, spacing, useTheme } from "@crm-antena1/ui";
import { useImplementationProjectByDeal } from "../api/implementationProjects";
import { IMPLEMENTATION_STAGE_LABELS } from "../lib/formatters";

interface ImplementationSectionProps {
  dealId: string;
}

/** Só aparece quando o negócio já foi marcado como Ganho — o trigger do
 * banco (migration 0009) cria o implementation_project automaticamente
 * nesse momento; esta seção apenas mostra o que já existe. */
export function ImplementationSection({ dealId }: ImplementationSectionProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const { data: project } = useImplementationProjectByDeal(dealId);

  if (!project) return null;

  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Implantação</Text>
      <Card onPress={() => router.push(`/implantacao/${project.id}`)}>
        <Text style={{ color: colors.text, fontWeight: "600" }}>Projeto de implantação</Text>
        <Badge label={IMPLEMENTATION_STAGE_LABELS[project.stage] ?? project.stage} />
      </Card>
    </View>
  );
}
