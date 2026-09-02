import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button, Input, spacing, useTheme } from "@crm-antena1/ui";
import type { ProductInput } from "../api/products";

interface ProductFormProps {
  initialValues?: Partial<ProductInput>;
  submitLabel: string;
  submitting?: boolean;
  onSubmit: (values: Partial<ProductInput>) => void;
}

export function ProductForm({ initialValues, submitLabel, submitting, onSubmit }: ProductFormProps) {
  const { colors } = useTheme();
  const [sku, setSku] = useState(initialValues?.sku ?? "");
  const [name, setName] = useState(initialValues?.name ?? "");
  const [category, setCategory] = useState(initialValues?.category ?? "");
  const [unitPrice, setUnitPrice] = useState(
    initialValues?.unit_price != null ? String(initialValues.unit_price) : "",
  );
  const [unitCost, setUnitCost] = useState(
    initialValues?.unit_cost != null ? String(initialValues.unit_cost) : "",
  );
  const [unit, setUnit] = useState(initialValues?.unit ?? "un");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit() {
    if (!sku.trim() || !name.trim() || !category.trim()) {
      setError("Preencha SKU, nome e categoria.");
      return;
    }
    setError(null);
    onSubmit({
      sku: sku.trim(),
      name: name.trim(),
      category: category.trim(),
      unit_price: unitPrice ? Number(unitPrice) : 0,
      unit_cost: unitCost ? Number(unitCost) : null,
      unit: unit.trim() || "un",
      active: true,
    });
  }

  return (
    <View style={{ gap: spacing.md }}>
      <Input label="SKU *" value={sku} onChangeText={setSku} autoCapitalize="characters" />
      <Input label="Nome *" value={name} onChangeText={setName} placeholder="ONT GPON (unidade)" />
      <Input label="Categoria *" value={category} onChangeText={setCategory} placeholder="GPON, Wi-Fi, Recorrência..." />
      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Input label="Preço de venda (R$)" value={unitPrice} onChangeText={setUnitPrice} keyboardType="numeric" />
        </View>
        <View style={{ flex: 1 }}>
          <Input label="Custo (R$)" value={unitCost} onChangeText={setUnitCost} keyboardType="numeric" />
        </View>
      </View>
      <Input label="Unidade" value={unit} onChangeText={setUnit} placeholder="un, diária, mês..." />

      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      <Button label={submitLabel} onPress={handleSubmit} loading={submitting} />
    </View>
  );
}
