import React, { useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Button, ChipSelect, Input, Screen, spacing, useTheme } from "@crm-antena1/ui";
import type { DealSourceType } from "@crm-antena1/core";
import { usePipelines } from "../../../src/api/pipelines";
import { useOrganization } from "../../../src/api/organizations";
import { useCreateDeal } from "../../../src/api/deals";
import { OrganizationPicker } from "../../../src/components/OrganizationPicker";
import { useSession } from "../../../src/lib/SessionProvider";
import { DEAL_SOURCE_LABELS } from "../../../src/lib/formatters";

const SOURCE_OPTIONS = Object.entries(DEAL_SOURCE_LABELS).map(([value, label]) => ({
  value: value as DealSourceType,
  label,
}));

export default function NovoNegocioScreen() {
  const params = useLocalSearchParams<{ organizationId?: string; pipelineId?: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { profile } = useSession();
  const { data: pipelines } = usePipelines();
  const { data: prefilledOrg } = useOrganization(params.organizationId);
  const { mutate: createDeal, isPending } = useCreateDeal();

  const [title, setTitle] = useState("");
  const [pickedOrganization, setPickedOrganization] = useState<{ id: string; name: string } | null>(
    null,
  );
  const [pickedPipelineId, setPickedPipelineId] = useState(params.pipelineId ?? "");
  const [estimatedValue, setEstimatedValue] = useState("");
  const [source, setSource] = useState<DealSourceType | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Deriva os valores efetivos do que foi escolhido manualmente ou, na
  // ausência disso, do que veio pela navegação (organização) / do funil
  // padrão (primeiro da lista) — sem precisar sincronizar via useEffect.
  const organization =
    pickedOrganization ?? (prefilledOrg ? { id: prefilledOrg.id, name: prefilledOrg.name } : null);
  const pipelineId = pickedPipelineId || pipelines?.[0]?.id || "";
  const pipeline = pipelines?.find((p) => p.id === pipelineId);
  const firstStage = pipeline?.stages[0];

  function handleSubmit() {
    if (!title.trim() || !organization?.id || !pipeline || !firstStage || !profile) {
      setError("Preencha o título e selecione a organização.");
      return;
    }
    setError(null);
    createDeal(
      {
        title: title.trim(),
        organization_id: organization.id,
        pipeline_id: pipeline.id,
        stage_id: firstStage.id,
        estimated_value: estimatedValue ? Number(estimatedValue) : null,
        source,
        owner_id: profile.id,
      },
      {
        onSuccess: (deal) => router.replace(`/negocio/${deal.id}`),
      },
    );
  }

  return (
    <Screen scroll>
      <View style={{ gap: spacing.md }}>
        <Input label="Título *" value={title} onChangeText={setTitle} placeholder="GPON — Hotel Praia Azul" />
        <OrganizationPicker value={organization} onChange={setPickedOrganization} />
        {pipelines && pipelines.length > 1 ? (
          <ChipSelect
            label="Funil"
            options={pipelines.map((p) => ({ value: p.id, label: p.name }))}
            value={pipelineId}
            onChange={setPickedPipelineId}
          />
        ) : null}
        <Input
          label="Valor estimado (R$)"
          value={estimatedValue}
          onChangeText={setEstimatedValue}
          keyboardType="numeric"
        />
        <ChipSelect label="Origem" options={SOURCE_OPTIONS} value={source} onChange={setSource} />

        {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
        <Button label="Criar negócio" onPress={handleSubmit} loading={isPending} />
      </View>
    </Screen>
  );
}
