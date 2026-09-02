import React, { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Badge, Button, Card, ChipSelect, Input, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { usePipelines } from "../../../src/api/pipelines";
import {
  useDeal,
  useDealContacts,
  useLinkContactToDeal,
  useMoveDealStage,
  useUpdateDeal,
} from "../../../src/api/deals";
import { useContacts } from "../../../src/api/contacts";
import { ActivitySection } from "../../../src/components/ActivitySection";
import { NotesSection } from "../../../src/components/NotesSection";
import { AttachmentsSection } from "../../../src/components/AttachmentsSection";
import { WhatsAppButton } from "../../../src/components/WhatsAppButton";
import { SiteSurveySection } from "../../../src/components/SiteSurveySection";
import { DealProductsSection } from "../../../src/components/DealProductsSection";
import { ProposalsSection } from "../../../src/components/ProposalsSection";
import { ImplementationSection } from "../../../src/components/ImplementationSection";
import { formatCurrencyBRL, formatDaysAgo } from "../../../src/lib/formatters";

export default function NegocioDetalheScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { data: deal, isLoading } = useDeal(id);
  const { data: pipelines } = usePipelines();
  const { data: linkedContacts } = useDealContacts(id);
  const { data: orgContacts } = useContacts(deal?.organization_id);
  const { mutate: moveStage } = useMoveDealStage(deal?.pipeline_id ?? "");
  const { mutate: updateDeal } = useUpdateDeal(id ?? "");
  const { mutate: linkContact } = useLinkContactToDeal(id ?? "");

  const [lostReasonDraft, setLostReasonDraft] = useState<{ stageId: string; reason: string } | null>(null);
  const [showLinkContacts, setShowLinkContacts] = useState(false);

  if (isLoading || !deal) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  const pipeline = pipelines?.find((p) => p.id === deal.pipeline_id);
  const dealId = deal.id;
  const stage = pipeline?.stages.find((s) => s.id === deal.stage_id);
  const linkedIds = new Set(linkedContacts?.map((c) => c.id));
  const availableContacts = (orgContacts ?? []).filter((c) => !linkedIds.has(c.id));

  function handleStageChange(stageId: string) {
    const targetStage = pipeline?.stages.find((s) => s.id === stageId);
    if (targetStage?.is_lost) {
      setLostReasonDraft({ stageId, reason: "" });
      return;
    }
    moveStage({ dealId, stageId });
  }

  function confirmLostReason() {
    if (!lostReasonDraft?.reason.trim()) return;
    updateDeal({ lost_reason: lostReasonDraft.reason.trim() });
    moveStage({ dealId, stageId: lostReasonDraft.stageId });
    setLostReasonDraft(null);
  }

  return (
    <Screen scroll>
      <View style={{ gap: spacing.lg }}>
        <Card style={{ gap: spacing.sm }}>
          <Text style={{ color: colors.text, fontSize: 20, fontWeight: "700" }}>{deal.title}</Text>
          <Text
            style={{ color: colors.primary, fontWeight: "600" }}
            onPress={() => router.push(`/contas/${deal.organization_id}`)}
          >
            {deal.organization?.name ?? "Organização"}
          </Text>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: "700" }}>
            {formatCurrencyBRL(deal.estimated_value)}
          </Text>
          <View style={{ flexDirection: "row", gap: spacing.xs, flexWrap: "wrap" }}>
            {stage ? <Badge label={stage.name} /> : null}
            <Badge label={`${formatDaysAgo(deal.stage_entered_at)} no estágio`} />
          </View>

          {pipeline ? (
            <ChipSelect
              label="Mover para"
              options={pipeline.stages.map((s) => ({ value: s.id, label: s.name }))}
              value={deal.stage_id}
              onChange={handleStageChange}
            />
          ) : null}

          {lostReasonDraft ? (
            <Card style={{ gap: spacing.sm }}>
              <Text style={{ color: colors.text, fontWeight: "600" }}>Motivo da perda *</Text>
              <Input
                value={lostReasonDraft.reason}
                onChangeText={(reason) => setLostReasonDraft({ ...lostReasonDraft, reason })}
                placeholder="Ex.: escolheu concorrente por preço"
              />
              <Button label="Confirmar perda" variant="danger" onPress={confirmLostReason} />
            </Card>
          ) : null}
        </Card>

        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>
              Contatos do negócio
            </Text>
            <Button
              label={showLinkContacts ? "Fechar" : "+ Vincular"}
              variant="secondary"
              onPress={() => setShowLinkContacts((v) => !v)}
            />
          </View>

          {(linkedContacts ?? []).map((contact) => (
            <Card key={contact.id}>
              <Text style={{ color: colors.text, fontWeight: "600" }}>{contact.name}</Text>
              <WhatsAppButton
                phone={contact.whatsapp || contact.phone}
                dealId={deal.id}
                contactId={contact.id}
                organizationId={deal.organization_id}
              />
            </Card>
          ))}

          {showLinkContacts
            ? availableContacts.map((contact) => (
                <Card key={contact.id} onPress={() => linkContact(contact.id)}>
                  <Text style={{ color: colors.primary }}>+ {contact.name}</Text>
                </Card>
              ))
            : null}
        </View>

        <DealProductsSection dealId={deal.id} />
        <ProposalsSection dealId={deal.id} />
        <ImplementationSection dealId={deal.id} />
        <SiteSurveySection dealId={deal.id} organizationId={deal.organization_id} />
        <ActivitySection dealId={deal.id} />
        <NotesSection dealId={deal.id} />
        <AttachmentsSection dealId={deal.id} />
      </View>
    </Screen>
  );
}
