import React, { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useLocalSearchParams } from "expo-router";
import { Badge, Button, Card, ChipSelect, Input, Screen, spacing, useTheme } from "@crm-antena1/ui";
import type { ProposalStatus } from "@crm-antena1/core";
import { useDeal } from "../../../src/api/deals";
import {
  useProposal,
  useProposalProducts,
  useProposalViewCount,
  useUpdateProposalSettings,
  useUpdateProposalStatus,
} from "../../../src/api/proposals";
import { generateAndShareProposalPdf } from "../../../src/lib/generateProposalPdf";
import { getProposalPublicUrl } from "../../../src/lib/appUrl";
import { useWhatsAppAction } from "../../../src/hooks/useWhatsAppAction";
import { useContacts } from "../../../src/api/contacts";
import { formatCurrencyBRL } from "../../../src/lib/formatters";

const STATUS_OPTIONS: { value: ProposalStatus; label: string }[] = [
  { value: "rascunho", label: "Rascunho" },
  { value: "enviada", label: "Enviada" },
  { value: "em_analise", label: "Em análise" },
  { value: "aceita", label: "Aceita" },
  { value: "recusada", label: "Recusada" },
];

export default function PropostaDetalheScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { data: proposal, isLoading } = useProposal(id);
  const { data: items } = useProposalProducts(id);
  const { data: deal } = useDeal(proposal?.deal_id);
  const { data: viewCount } = useProposalViewCount(id);
  const { data: contacts } = useContacts(deal?.organization_id);
  const { mutate: updateStatus } = useUpdateProposalStatus(id ?? "", proposal?.deal_id ?? "");
  const { mutate: updateSettings } = useUpdateProposalSettings(id ?? "");
  const { sendWhatsApp } = useWhatsAppAction();

  const [discountDraft, setDiscountDraft] = useState<string | null>(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);

  if (isLoading || !proposal) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  const proposalDealId = proposal.deal_id;
  const publicUrl = getProposalPublicUrl(proposal.public_token);
  const total = (proposal.capex_value ?? 0) + (proposal.opex_value ?? 0);
  const totalAfterDiscount = total * (1 - proposal.discount_pct / 100);

  async function handleGeneratePdf() {
    if (!proposal || !deal) return;
    setGeneratingPdf(true);
    try {
      await generateAndShareProposalPdf({
        proposal,
        items: items ?? [],
        organizationName: deal.organization?.name ?? "Organização",
        dealTitle: deal.title,
      });
    } finally {
      setGeneratingPdf(false);
    }
  }

  async function handleCopyLink() {
    await Clipboard.setStringAsync(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleSendWhatsApp() {
    const contactWithPhone = contacts?.find((c) => c.whatsapp || c.phone);
    if (!contactWithPhone) return;
    setSendingWhatsApp(true);
    try {
      await sendWhatsApp({
        phone: (contactWithPhone.whatsapp || contactWithPhone.phone) as string,
        freeText: `Olá! Segue a proposta comercial da Antena1 para ${deal?.organization?.name}: ${publicUrl}`,
        dealId: proposalDealId,
        contactId: contactWithPhone.id,
        organizationId: deal?.organization_id,
      });
      updateStatus("enviada");
    } finally {
      setSendingWhatsApp(false);
    }
  }

  return (
    <Screen scroll>
      <View style={{ gap: spacing.md }}>
        <Card style={{ gap: spacing.sm }}>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: "700" }}>
            Proposta v{proposal.version} — {deal?.organization?.name}
          </Text>
          <Badge label={proposal.status} />
          <ChipSelect
            label="Status"
            options={STATUS_OPTIONS}
            value={proposal.status}
            onChange={(status) => updateStatus(status)}
          />
        </Card>

        <Card style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.text, fontWeight: "700" }}>Valores</Text>
          <Text style={{ color: colors.textMuted }}>CAPEX: {formatCurrencyBRL(proposal.capex_value ?? 0)}</Text>
          <Text style={{ color: colors.textMuted }}>OPEX (mensal): {formatCurrencyBRL(proposal.opex_value ?? 0)}</Text>
          {proposal.margin_pct != null ? (
            <Text style={{ color: colors.textMuted }}>Margem: {proposal.margin_pct}%</Text>
          ) : null}
          <Input
            label="Desconto (%)"
            value={discountDraft ?? String(proposal.discount_pct)}
            onChangeText={setDiscountDraft}
            onBlur={() => {
              if (discountDraft !== null) {
                updateSettings({ discount_pct: Number(discountDraft) || 0 });
                setDiscountDraft(null);
              }
            }}
            keyboardType="numeric"
          />
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: "700" }}>
            Total: {formatCurrencyBRL(totalAfterDiscount)}
          </Text>
        </Card>

        <Card style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.text, fontWeight: "700" }}>Itens</Text>
          {(items ?? []).map((item) => (
            <Text key={item.id} style={{ color: colors.text }}>
              {item.quantity}x {item.product_name} — {formatCurrencyBRL(item.unit_price)}
            </Text>
          ))}
        </Card>

        <Card>
          <Button
            label={
              proposal.include_architecture_comparison
                ? "✓ Comparativo GPON x AP corredor incluído"
                : "Incluir comparativo GPON x AP corredor"
            }
            variant={proposal.include_architecture_comparison ? "primary" : "secondary"}
            onPress={() => updateSettings({ include_architecture_comparison: !proposal.include_architecture_comparison })}
          />
        </Card>

        <Button label="📄 Gerar PDF e compartilhar" loading={generatingPdf} onPress={handleGeneratePdf} />
        <Button label="💬 Enviar por WhatsApp" variant="secondary" loading={sendingWhatsApp} onPress={handleSendWhatsApp} />
        <Button label={copied ? "✓ Link copiado" : "🔗 Copiar link rastreável"} variant="secondary" onPress={handleCopyLink} />

        <Text style={{ color: colors.textMuted, fontSize: 12 }}>
          {viewCount != null ? `Visualizado ${viewCount}x pelo cliente` : ""}
        </Text>
      </View>
    </Screen>
  );
}
