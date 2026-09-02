import React, { useState } from "react";
import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Badge, Button, Card, Input, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { useProducts } from "../../../src/api/products";
import { useSession } from "../../../src/lib/SessionProvider";
import { formatCurrencyBRL } from "../../../src/lib/formatters";

export default function ProdutosScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { profile } = useSession();
  const [search, setSearch] = useState("");
  const { data: products, isLoading } = useProducts();

  const filtered = (products ?? []).filter(
    (p) => p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Screen padded={false}>
      <View style={{ padding: spacing.md, gap: spacing.md }}>
        <Input placeholder="Buscar produto..." value={search} onChangeText={setSearch} autoCapitalize="none" />
        {profile?.role === "admin_gestor" ? (
          <Button label="+ Novo produto" onPress={() => router.push("/produtos/novo")} />
        ) : null}
      </View>

      {isLoading ? (
        <ActivityIndicator style={{ marginTop: spacing.lg }} color={colors.primary} />
      ) : (
        <FlatList
          contentContainerStyle={{ padding: spacing.md, gap: spacing.sm, paddingTop: 0 }}
          data={filtered}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <Text style={{ color: colors.textMuted, textAlign: "center", marginTop: spacing.lg }}>
              Nenhum produto cadastrado.
            </Text>
          }
          renderItem={({ item }) => (
            <Card
              onPress={
                profile?.role === "admin_gestor" ? () => router.push(`/produtos/${item.id}`) : undefined
              }
            >
              <Text style={{ color: colors.text, fontWeight: "700" }}>{item.name}</Text>
              <View style={{ flexDirection: "row", gap: spacing.xs, alignItems: "center" }}>
                <Badge label={item.category} />
                <Text style={{ color: colors.textMuted }}>{item.sku}</Text>
              </View>
              <Text style={{ color: colors.primary, fontWeight: "600" }}>
                {formatCurrencyBRL(item.unit_price)} / {item.unit}
              </Text>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}
