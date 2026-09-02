import React, { useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Badge, Button, Card, spacing, useTheme } from "@crm-antena1/ui";
import { useDealProducts } from "../api/dealProducts";
import { useCreateProposalVersion, useProposalsByDeal } from "../api/proposals";
import { formatCurrencyBRL, formatDateBR } from "../lib/formatters";

const STATUS_LABELS: Record<string, string> = {
  rascunho: "Rascunho",
  enviada: "Enviada",
  em_analise: "Em análise",
  aceita: "Aceita",
  recusada: "Recusada",
};

const STATUS_TONE: Record<string, "neutral" | "success" | "warning" | "danger"> = {
  rascunho: "neutral",
  enviada: "warning",
  em_analise: "warning",
  aceita: "success",
  recusada: "danger",
};

interface ProposalsSectionProps {
  dealId: string;
}

export function ProposalsSection({ dealId }: ProposalsSectionProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const { data: proposals } = useProposalsByDeal(dealId);
  const { data: dealProducts } = useDealProducts(dealId);
  const { mutate: createVersion, isPending } = useCreateProposalVersion(dealId);
  const [error, setError] = useState<string | null>(null);

  function handleCreate() {
    if (!dealProducts || dealProducts.length === 0) {
      setError("Adicione ao menos um produto ao negócio antes de gerar uma proposta.");
      return;
    }
    setError(null);
    createVersion(
      { dealProducts, discountPct: 0, scope: null },
      { onSuccess: (proposal) => router.push(`/proposta/${proposal.id}`) },
    );
  }

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Propostas</Text>
        <Button label="+ Nova versão" variant="secondary" loading={isPending} onPress={handleCreate} />
      </View>

      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}

      {(proposals ?? []).length === 0 ? (
        <Text style={{ color: colors.textMuted }}>Nenhuma proposta gerada ainda.</Text>
      ) : (
        (proposals ?? []).map((proposal) => (
          <Card key={proposal.id} onPress={() => router.push(`/proposta/${proposal.id}`)}>
            <Text style={{ color: colors.text, fontWeight: "600" }}>Versão {proposal.version}</Text>
            <Badge label={STATUS_LABELS[proposal.status] ?? proposal.status} tone={STATUS_TONE[proposal.status]} />
            <Text style={{ color: colors.primary, fontWeight: "600" }}>
              {formatCurrencyBRL((proposal.capex_value ?? 0) + (proposal.opex_value ?? 0))}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>{formatDateBR(proposal.created_at)}</Text>
          </Card>
        ))
      )}
    </View>
  );
}
