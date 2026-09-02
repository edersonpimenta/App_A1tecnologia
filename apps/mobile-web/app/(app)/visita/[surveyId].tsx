import React, { useMemo, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { SITE_SURVEY_SECTIONS, calculateSiteSurveyProgress } from "@crm-antena1/core";
import { Badge, Button, Card, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { useDeal } from "../../../src/api/deals";
import { useSignSiteSurvey, useSiteSurvey } from "../../../src/api/siteSurveys";
import { SiteSurveySectionCard } from "../../../src/components/SiteSurveySectionCard";
import { SignaturePad } from "../../../src/components/SignaturePad";
import { persistSignatureFile } from "../../../src/offline/photoQueue";
import { generateAndShareSiteSurveyPdf } from "../../../src/lib/generateSiteSurveyPdf";
import { useSession } from "../../../src/lib/SessionProvider";
import { formatDateBR } from "../../../src/lib/formatters";

export default function VisitaTecnicaScreen() {
  const { surveyId } = useLocalSearchParams<{ surveyId: string }>();
  const { colors } = useTheme();
  const { profile } = useSession();
  const { data: survey, isLoading } = useSiteSurvey(surveyId);
  const { data: deal } = useDeal(survey?.deal_id);
  const { mutate: signSurvey } = useSignSiteSurvey(surveyId ?? "");
  const [signing, setSigning] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const progress = useMemo(() => calculateSiteSurveyProgress(survey?.sections ?? {}), [survey]);

  if (isLoading || !survey) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  async function handleSignatureSave(localUri: string) {
    setSigning(true);
    try {
      const persistedUri = await persistSignatureFile(localUri, surveyId as string);
      signSurvey(persistedUri);
    } finally {
      setSigning(false);
    }
  }

  async function handleGeneratePdf() {
    if (!survey) return;
    setGeneratingPdf(true);
    try {
      await generateAndShareSiteSurveyPdf({
        survey,
        organizationName: deal?.organization?.name ?? "Organização",
        dealTitle: deal?.title ?? "Negócio",
        responsibleName: profile?.full_name ?? "Responsável",
      });
    } finally {
      setGeneratingPdf(false);
    }
  }

  return (
    <Screen scroll>
      <View style={{ gap: spacing.md }}>
        <Card style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>
            {deal?.organization?.name ?? "Visita técnica"}
          </Text>
          <Text style={{ color: colors.textMuted }}>{deal?.title}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <Badge
              label={`${progress.percent}% preenchido (${progress.filledFields}/${progress.totalFields})`}
              tone={progress.percent === 100 ? "success" : "neutral"}
            />
          </View>
        </Card>

        {SITE_SURVEY_SECTIONS.map((section, index) => (
          <SiteSurveySectionCard
            key={section.key}
            siteSurveyId={survey.id}
            section={section}
            initialAnswers={survey.sections[section.key] ?? {}}
            defaultOpen={index === 0}
          />
        ))}

        <Card style={{ gap: spacing.sm }}>
          <Text style={{ color: colors.text, fontWeight: "700" }}>Assinatura do responsável</Text>
          {survey.signature_url ? (
            <Text style={{ color: colors.textMuted }}>
              Assinado em {formatDateBR(survey.signed_at)} — toque em "Limpar" abaixo para assinar de novo
            </Text>
          ) : null}
          <SignaturePad onSave={handleSignatureSave} />
          {signing ? <ActivityIndicator color={colors.primary} /> : null}
        </Card>

        <Button
          label="📄 Gerar PDF do levantamento"
          loading={generatingPdf}
          onPress={handleGeneratePdf}
        />
      </View>
    </Screen>
  );
}
