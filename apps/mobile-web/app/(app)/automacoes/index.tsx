import React from "react";
import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { describeAutomation } from "@crm-antena1/core";
import { Badge, Button, Card, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { useAutomations } from "../../../src/api/automations";
import { useSession } from "../../../src/lib/SessionProvider";

export default function AutomacoesScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { profile } = useSession();
  const { data: automations, isLoading } = useAutomations();
  const isAdmin = profile?.role === "admin_gestor";

  return (
    <Screen padded={false}>
      <View style={{ padding: spacing.md, gap: spacing.md }}>
        {isAdmin ? <Button label="+ Nova automação" onPress={() => router.push("/automacoes/nova")} /> : null}
      </View>

      {isLoading ? (
        <ActivityIndicator style={{ marginTop: spacing.lg }} color={colors.primary} />
      ) : (
        <FlatList
          contentContainerStyle={{ padding: spacing.md, gap: spacing.sm, paddingTop: 0 }}
          data={automations ?? []}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <Text style={{ color: colors.textMuted, textAlign: "center", marginTop: spacing.lg }}>
              Nenhuma automação configurada.
            </Text>
          }
          renderItem={({ item }) => (
            <Card onPress={isAdmin ? () => router.push(`/automacoes/${item.id}`) : undefined} style={{ gap: spacing.xs }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ color: colors.text, fontWeight: "700" }}>{item.name}</Text>
                <Badge label={item.active ? "Ativa" : "Inativa"} tone={item.active ? "success" : "neutral"} />
              </View>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>{describeAutomation(item)}</Text>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}
