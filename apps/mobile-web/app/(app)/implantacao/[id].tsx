import React, { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useLocalSearchParams } from "expo-router";
import { IMPLEMENTATION_STAGES } from "@crm-antena1/core";
import { Button, Card, ChipSelect, Input, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { useDeal } from "../../../src/api/deals";
import { useImplementationProject, useUpdateImplementationProject } from "../../../src/api/implementationProjects";
import { useInstallationChecklists } from "../../../src/api/installationChecklists";
import { useMaterialsConsumed, useMaterialsPlanned } from "../../../src/api/materials";
import { useOccurrences } from "../../../src/api/occurrences";
import { useAcceptanceTerms } from "../../../src/api/acceptanceTerm";
import { InstallationChecklistsSection } from "../../../src/components/InstallationChecklistsSection";
import { MaterialsSection } from "../../../src/components/MaterialsSection";
import { OccurrencesSection } from "../../../src/components/OccurrencesSection";
import { AcceptanceTermSection } from "../../../src/components/AcceptanceTermSection";
import { MaintenanceContractSection } from "../../../src/components/MaintenanceContractSection";
import { generateAndShareDeliveryReportPdf } from "../../../src/lib/generateDeliveryReportPdf";
import { getImplementationPortalUrl } from "../../../src/lib/appUrl";
import { IMPLEMENTATION_STAGE_LABELS } from "../../../src/lib/formatters";

export default function ImplantacaoDetalheScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { data: project, isLoading } = useImplementationProject(id);
  const { data: deal } = useDeal(project?.deal_id);
  const { mutate: updateProject } = useUpdateImplementationProject(id ?? "");
  const { data: checklists } = useInstallationChecklists(id);
  const { data: planned } = useMaterialsPlanned(id);
  const { data: consumed } = useMaterialsConsumed(id);
  const { data: occurrences } = useOccurrences(id);
  const { data: acceptanceTerms } = useAcceptanceTerms(id);

  const [scopeDraft, setScopeDraft] = useState<string | null>(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isLoading || !project) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  const portalUrl = getImplementationPortalUrl(project.public_token);

  async function handleGeneratePdf() {
    if (!project || !deal) return;
    setGeneratingPdf(true);
    try {
      await generateAndShareDeliveryReportPdf({
        project,
        organizationName: deal.organization?.name ?? "Organização",
        dealTitle: deal.title,
        checklists: checklists ?? [],
        planned: planned ?? [],
        consumed: consumed ?? [],
        occurrences: occurrences ?? [],
        acceptanceTerm: acceptanceTerms?.[0] ?? null,
      });
    } finally {
      setGeneratingPdf(false);
    }
  }

  async function handleCopyPortalLink() {
    await Clipboard.setStringAsync(portalUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Screen scroll>
      <View style={{ gap: spacing.lg }}>
        <Card style={{ gap: spacing.sm }}>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: "700" }}>
            {deal?.organization?.name} — {deal?.title}
          </Text>
          <ChipSelect
            label="Estágio"
            options={IMPLEMENTATION_STAGES.map((stage) => ({ value: stage, label: IMPLEMENTATION_STAGE_LABELS[stage] }))}
            value={project.stage}
            onChange={(stage) => updateProject({ stage })}
          />
          <Input
            label="Escopo"
            value={scopeDraft ?? project.scope ?? ""}
            onChangeText={setScopeDraft}
            onBlur={() => {
              if (scopeDraft !== null) {
                updateProject({ scope: scopeDraft });
                setScopeDraft(null);
              }
            }}
            multiline
          />
          <Button label={copied ? "✓ Link copiado" : "🔗 Copiar link do portal do cliente"} variant="secondary" onPress={handleCopyPortalLink} />
        </Card>

        <InstallationChecklistsSection projectId={project.id} />
        <MaterialsSection projectId={project.id} />
        <OccurrencesSection projectId={project.id} />
        <AcceptanceTermSection project={project} />
        {deal?.organization_id ? (
          <MaintenanceContractSection projectId={project.id} organizationId={deal.organization_id} />
        ) : null}

        <Button label="📄 Gerar relatório de entrega (PDF)" loading={generatingPdf} onPress={handleGeneratePdf} />
      </View>
    </Screen>
  );
}
