import React, { useState } from "react";
import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Button, Card, Input, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { useOrganizations } from "../../../src/api/organizations";
import { ORGANIZATION_TYPE_LABELS } from "../../../src/lib/formatters";

export default function OrganizacoesScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const { data: organizations, isLoading } = useOrganizations(search);

  return (
    <Screen padded={false}>
      <View style={{ padding: spacing.md, gap: spacing.md }}>
        <Input
          placeholder="Buscar organização..."
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
        />
        <Button label="+ Nova organização" onPress={() => router.push("/contas/novo")} />
      </View>

      {isLoading ? (
        <ActivityIndicator style={{ marginTop: spacing.lg }} color={colors.primary} />
      ) : (
        <FlatList
          contentContainerStyle={{ padding: spacing.md, gap: spacing.sm, paddingTop: 0 }}
          data={organizations ?? []}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <Text style={{ color: colors.textMuted, textAlign: "center", marginTop: spacing.lg }}>
              Nenhuma organização encontrada.
            </Text>
          }
          renderItem={({ item }) => (
            <Card onPress={() => router.push(`/contas/${item.id}`)}>
              <Text style={{ color: colors.text, fontWeight: "700" }}>{item.name}</Text>
              <Text style={{ color: colors.textMuted }}>
                {ORGANIZATION_TYPE_LABELS[item.type] ?? item.type}
                {item.city ? ` · ${item.city}${item.state ? `/${item.state}` : ""}` : ""}
                {item.units_count ? ` · ${item.units_count} UHs` : ""}
              </Text>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}
