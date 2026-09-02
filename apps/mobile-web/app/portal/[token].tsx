import React, { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Card, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { supabase } from "../../src/lib/supabase";
import { IMPLEMENTATION_STAGE_LABELS, formatDateBR } from "../../src/lib/formatters";
import { IMPLEMENTATION_STAGES } from "@crm-antena1/core";

interface PublicStatus {
  organization_name: string;
  stage: string;
  planned_end_date: string | null;
  checklist_total: number;
  checklist_done: number;
}

/**
 * Portal do cliente — versão simples (link público, sem login) decidida no
 * briefing. Mostra só o essencial: em qual estágio a implantação está e o
 * progresso do checklist. Usa a RPC get_implementation_status_by_token
 * (SECURITY DEFINER, migration 0012).
 */
export default function ClientPortalScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { colors } = useTheme();
  const [status, setStatus] = useState<PublicStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    supabase
      .rpc("get_implementation_status_by_token", { p_token: token })
      .then(({ data }) => {
        if (cancelled) return;
        if (!data || data.length === 0) {
          setNotFound(true);
        } else {
          setStatus(data[0] as PublicStatus);
        }
        setLoading(false);
      });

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

  if (notFound || !status) {
    return (
      <Screen>
        <Text style={{ color: colors.text, textAlign: "center", marginTop: spacing.lg }}>
          Projeto não encontrado ou link expirado.
        </Text>
      </Screen>
    );
  }

  const currentStageIndex = IMPLEMENTATION_STAGES.indexOf(status.stage as (typeof IMPLEMENTATION_STAGES)[number]);

  return (
    <Screen scroll>
      <View style={{ gap: spacing.lg, maxWidth: 640, width: "100%", alignSelf: "center" }}>
        <View style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.primary, fontSize: 22, fontWeight: "700" }}>
            Acompanhamento da implantação — Antena1 Tecnologia
          </Text>
          <Text style={{ color: colors.text, fontSize: 16 }}>{status.organization_name}</Text>
        </View>

        <Card style={{ gap: spacing.sm }}>
          <Text style={{ color: colors.text, fontWeight: "700" }}>Etapas</Text>
          {IMPLEMENTATION_STAGES.map((stage, index) => (
            <Text
              key={stage}
              style={{
                color: index <= currentStageIndex ? colors.primary : colors.textMuted,
                fontWeight: index === currentStageIndex ? "700" : "400",
              }}
            >
              {index <= currentStageIndex ? "✓ " : "○ "}
              {IMPLEMENTATION_STAGE_LABELS[stage]}
            </Text>
          ))}
        </Card>

        <Card style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.text, fontWeight: "700" }}>Checklist de instalação</Text>
          <Text style={{ color: colors.textMuted }}>
            {status.checklist_done} de {status.checklist_total} itens concluídos
          </Text>
          <Text style={{ color: colors.textMuted }}>Previsão de conclusão: {formatDateBR(status.planned_end_date)}</Text>
        </Card>

        <Text style={{ color: colors.textMuted, fontSize: 11, textAlign: "center" }}>
          Antena1 Tecnologia — Natal/RN e Fortaleza/CE
        </Text>
      </View>
    </Screen>
  );
}
