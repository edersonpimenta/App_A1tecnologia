import React from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Badge, Button, Card, spacing, useTheme } from "@crm-antena1/ui";
import { calculateSiteSurveyProgress } from "@crm-antena1/core";
import { useSiteSurveysByDeal } from "../api/siteSurveys";
import { formatDateBR } from "../lib/formatters";

interface SiteSurveySectionProps {
  dealId: string;
  organizationId: string;
}

export function SiteSurveySection({ dealId, organizationId }: SiteSurveySectionProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const { data: surveys } = useSiteSurveysByDeal(dealId);

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Visita técnica</Text>
        <Button
          label="+ Nova visita"
          variant="secondary"
          onPress={() => router.push({ pathname: "/visita/nova", params: { dealId, organizationId } })}
        />
      </View>

      {(surveys ?? []).length === 0 ? (
        <Text style={{ color: colors.textMuted }}>Nenhuma visita técnica registrada ainda.</Text>
      ) : (
        (surveys ?? []).map((survey) => {
          const progress = calculateSiteSurveyProgress(survey.sections);
          return (
            <Card key={survey.id} onPress={() => router.push(`/visita/${survey.id}`)}>
              <Text style={{ color: colors.text, fontWeight: "600" }}>
                Levantamento de {formatDateBR(survey.created_at)}
              </Text>
              <View style={{ flexDirection: "row", gap: spacing.xs }}>
                <Badge
                  label={`${progress.percent}% preenchido`}
                  tone={progress.percent === 100 ? "success" : "neutral"}
                />
                {survey.signature_url ? <Badge label="Assinado" tone="success" /> : null}
              </View>
            </Card>
          );
        })
      )}
    </View>
  );
}
