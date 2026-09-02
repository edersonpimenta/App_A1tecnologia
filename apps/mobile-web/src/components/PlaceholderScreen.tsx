import React from "react";
import { Text, View } from "react-native";
import { Card, Screen, spacing, useTheme } from "@crm-antena1/ui";

interface PlaceholderScreenProps {
  title: string;
  description: string;
  phase: string;
}

/**
 * Tela de espaço reservado para módulos que ainda serão implementados nas
 * próximas fases (ver seção 8 do briefing). Mostra o que vai entrar aqui e
 * em qual fase, para o time acompanhar o progresso navegando no app real.
 */
export function PlaceholderScreen({ title, description, phase }: PlaceholderScreenProps) {
  const { colors } = useTheme();
  return (
    <Screen>
      <View style={{ gap: spacing.md }}>
        <Text style={{ fontSize: 22, fontWeight: "700", color: colors.text }}>{title}</Text>
        <Card>
          <Text style={{ color: colors.text }}>{description}</Text>
          <Text style={{ color: colors.textMuted, marginTop: spacing.sm }}>{phase}</Text>
        </Card>
      </View>
    </Screen>
  );
}
