import React, { useState } from "react";
import { Text, View } from "react-native";
import { Badge, Button, Card, Input, spacing, useTheme } from "@crm-antena1/ui";
import { calculateMaterialOverruns } from "@crm-antena1/core";
import { useProducts } from "../api/products";
import { useAddMaterialConsumed, useAddMaterialPlanned, useMaterialsConsumed, useMaterialsPlanned } from "../api/materials";
import { useSession } from "../lib/SessionProvider";

interface MaterialsSectionProps {
  projectId: string;
}

export function MaterialsSection({ projectId }: MaterialsSectionProps) {
  const { colors } = useTheme();
  const { profile } = useSession();
  const { data: planned } = useMaterialsPlanned(projectId);
  const { data: consumed } = useMaterialsConsumed(projectId);
  const { data: catalog } = useProducts();
  const { mutate: addPlanned } = useAddMaterialPlanned(projectId);
  const { mutate: addConsumed } = useAddMaterialConsumed(projectId);

  const [showAddPlanned, setShowAddPlanned] = useState(false);
  const [showAddConsumed, setShowAddConsumed] = useState(false);
  const [search, setSearch] = useState("");
  const [quantity, setQuantity] = useState("1");

  const usages = (planned ?? []).map((p) => {
    const consumedQty = (consumed ?? [])
      .filter((c) => c.product_id === p.product_id)
      .reduce((sum, c) => sum + c.quantity_consumed, 0);
    return {
      productId: p.product_id,
      productName: p.product.name,
      plannedQuantity: p.quantity_planned,
      consumedQuantity: consumedQty,
    };
  });
  const overruns = calculateMaterialOverruns(usages);

  const filteredCatalog = (catalog ?? []).filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Materiais</Text>

      {overruns.map((usage) => (
        <Card key={usage.productId}>
          <Text style={{ color: colors.text, fontWeight: "600" }}>{usage.productName}</Text>
          <Text style={{ color: colors.textMuted }}>
            Previsto: {usage.plannedQuantity} · Consumido: {usage.consumedQuantity}
          </Text>
          {usage.isOverrun ? (
            <Badge label={`Estouro: +${usage.overrunQuantity}${usage.overrunPct != null ? ` (${usage.overrunPct}%)` : ""}`} tone="danger" />
          ) : null}
        </Card>
      ))}

      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Button label="+ Previsto" variant="secondary" onPress={() => { setShowAddPlanned((v) => !v); setShowAddConsumed(false); }} />
        </View>
        <View style={{ flex: 1 }}>
          <Button label="+ Consumido" variant="secondary" onPress={() => { setShowAddConsumed((v) => !v); setShowAddPlanned(false); }} />
        </View>
      </View>

      {showAddPlanned || showAddConsumed ? (
        <Card style={{ gap: spacing.sm }}>
          <Input label="Buscar produto" value={search} onChangeText={setSearch} />
          <Input label="Quantidade" value={quantity} onChangeText={setQuantity} keyboardType="numeric" />
          {filteredCatalog.slice(0, 6).map((product) => (
            <Card
              key={product.id}
              onPress={() => {
                const qty = Number(quantity) || 1;
                if (showAddPlanned) addPlanned({ productId: product.id, quantity: qty });
                else addConsumed({ productId: product.id, quantity: qty, recordedBy: profile?.id ?? null });
                setShowAddPlanned(false);
                setShowAddConsumed(false);
                setSearch("");
                setQuantity("1");
              }}
            >
              <Text style={{ color: colors.text }}>{product.name}</Text>
            </Card>
          ))}
        </Card>
      ) : null}
    </View>
  );
}
