import React from "react";
import { Link } from "expo-router";
import { Text, View } from "react-native";
import { Screen, spacing, useTheme } from "@crm-antena1/ui";

export default function NotFoundScreen() {
  const { colors } = useTheme();
  return (
    <Screen>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md }}>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: "700" }}>
          Tela não encontrada
        </Text>
        <Link href="/(app)" style={{ color: colors.primary }}>
          Voltar ao início
        </Link>
      </View>
    </Screen>
  );
}
