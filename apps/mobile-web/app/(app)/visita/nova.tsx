import React, { useEffect, useRef } from "react";
import { ActivityIndicator, Text } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Screen, spacing, useTheme } from "@crm-antena1/ui";
import { useCreateSiteSurvey } from "../../../src/api/siteSurveys";
import { useSession } from "../../../src/lib/SessionProvider";

/** Cria a visita técnica e já entra no formulário — sem tela intermediária,
 * já que não há nada a preencher antes de começar (funciona offline: a
 * criação é local e instantânea). */
export default function NovaVisitaScreen() {
  const params = useLocalSearchParams<{ dealId: string; organizationId: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { profile } = useSession();
  const { mutate: createSurvey } = useCreateSiteSurvey();
  const started = useRef(false);

  useEffect(() => {
    if (started.current || !profile) return;
    started.current = true;
    createSurvey(
      { deal_id: params.dealId, organization_id: params.organizationId, responsible_id: profile.id },
      { onSuccess: (survey) => router.replace(`/visita/${survey.id}`) },
    );
  }, [profile, params.dealId, params.organizationId, createSurvey, router]);

  return (
    <Screen>
      <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      <Text style={{ color: colors.textMuted, textAlign: "center", marginTop: spacing.sm }}>
        Iniciando visita técnica...
      </Text>
    </Screen>
  );
}
