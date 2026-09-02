import React, { useEffect, useState } from "react";
import { ActivityIndicator, Platform, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Badge, Card, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { GPON_VS_WIFI_CORRIDOR_COMPARISON } from "@crm-antena1/core";
import { supabase } from "../../src/lib/supabase";
import { formatCurrencyBRL, formatDateBR } from "../../src/lib/formatters";

interface PublicProposal {
  id: string;
  version: number;
  status: string;
  scope: string | null;
  capex_value: number | null;
  opex_value: number | null;
  discount_pct: number;
  file_url: string | null;
  valid_until: string | null;
  organization_name: string;
  include_architecture_comparison: boolean;
}

interface PublicProposalItem {
  product_name: string;
  category: string | null;
  quantity: number;
  unit_price: number;
}

const STATUS_LABELS: Record<string, string> = {
  rascunho: "Rascunho",
  enviada: "Enviada",
  em_analise: "Em análise",
  aceita: "Aceita",
  recusada: "Recusada",
};

/**
 * Página pública da proposta — sem login, acessada pelo cliente via link
 * compartilhado (WhatsApp/e-mail). Usa só as RPCs SECURITY DEFINER criadas
 * nas migrations 0012/0014, nunca acesso direto às tabelas.
 */
export default function PublicProposalScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { colors } = useTheme();
  const [proposal, setProposal] = useState<PublicProposal | null>(null);
  const [items, setItems] = useState<PublicProposalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    (async () => {
      const [{ data: proposalRows }, { data: itemRows }] = await Promise.all([
        supabase.rpc("get_proposal_by_token", { p_token: token }),
        supabase.rpc("get_proposal_products_by_token", { p_token: token }),
      ]);

      if (cancelled) return;

      if (!proposalRows || proposalRows.length === 0) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setProposal(proposalRows[0] as PublicProposal);
      setItems((itemRows ?? []) as PublicProposalItem[]);
      setLoading(false);

      await supabase.rpc("record_proposal_view", {
        p_token: token,
        p_user_agent: Platform.OS === "web" ? navigator.userAgent : `expo-${Platform.OS}`,
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  if (notFound || !proposal) {
    return (
      <Screen>
        <Text style={{ color: colors.text, textAlign: "center", marginTop: spacing.lg }}>
          Proposta não encontrada ou link expirado.
        </Text>
      </Screen>
    );
  }

  const total = (proposal.capex_value ?? 0) + (proposal.opex_value ?? 0);
  const totalAfterDiscount = total * (1 - proposal.discount_pct / 100);

  return (
    <Screen scroll>
      <View style={{ gap: spacing.lg, maxWidth: 640, width: "100%", alignSelf: "center" }}>
        <View style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.primary, fontSize: 22, fontWeight: "700" }}>
            Proposta comercial — Antena1 Tecnologia
          </Text>
          <Text style={{ color: colors.text, fontSize: 16 }}>{proposal.organization_name}</Text>
          <Badge label={STATUS_LABELS[proposal.status] ?? proposal.status} />
        </View>

        {proposal.scope ? (
          <Card>
            <Text style={{ color: colors.text, fontWeight: "700" }}>Escopo</Text>
            <Text style={{ color: colors.text }}>{proposal.scope}</Text>
          </Card>
        ) : null}

        <Card style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.text, fontWeight: "700" }}>Itens</Text>
          {items.map((item, i) => (
            <View key={i} style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: colors.text }}>
                {item.quantity}x {item.product_name}
              </Text>
              <Text style={{ color: colors.textMuted }}>
                {formatCurrencyBRL(item.quantity * item.unit_price)}
              </Text>
            </View>
          ))}
        </Card>

        <Card style={{ gap: spacing.xs }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: colors.textMuted }}>CAPEX (investimento inicial)</Text>
            <Text style={{ color: colors.text }}>{formatCurrencyBRL(proposal.capex_value ?? 0)}</Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: colors.textMuted }}>OPEX (recorrência mensal)</Text>
            <Text style={{ color: colors.text }}>{formatCurrencyBRL(proposal.opex_value ?? 0)}</Text>
          </View>
          {proposal.discount_pct > 0 ? (
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: colors.textMuted }}>Desconto</Text>
              <Text style={{ color: colors.text }}>{proposal.discount_pct}%</Text>
            </View>
          ) : null}
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: spacing.xs }}>
            <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Total</Text>
            <Text style={{ color: colors.primary, fontWeight: "700", fontSize: 16 }}>
              {formatCurrencyBRL(totalAfterDiscount)}
            </Text>
          </View>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            Válida até {formatDateBR(proposal.valid_until)}
          </Text>
        </Card>

        {proposal.include_architecture_comparison ? (
          <Card style={{ gap: spacing.sm }}>
            <Text style={{ color: colors.text, fontWeight: "700" }}>
              Comparativo de arquitetura — GPON com ONT x Wi-Fi em corredor
            </Text>
            {GPON_VS_WIFI_CORRIDOR_COMPARISON.map((row) => (
              <View key={row.aspect} style={{ gap: 2 }}>
                <Text style={{ color: colors.primary, fontWeight: "600", fontSize: 13 }}>{row.aspect}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>Wi-Fi em corredor: {row.wifiCorridor}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>GPON com ONT: {row.gponOnt}</Text>
              </View>
            ))}
          </Card>
        ) : null}

        <Text style={{ color: colors.textMuted, fontSize: 11, textAlign: "center" }}>
          Antena1 Tecnologia — Natal/RN e Fortaleza/CE
        </Text>
      </View>
    </Screen>
  );
}
