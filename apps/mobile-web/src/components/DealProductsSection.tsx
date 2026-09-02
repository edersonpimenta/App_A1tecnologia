import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button, Card, Input, spacing, useTheme } from "@crm-antena1/ui";
import { useProducts } from "../api/products";
import {
  useAddDealProduct,
  useDealProducts,
  useRemoveDealProduct,
  useUpdateDealProduct,
} from "../api/dealProducts";
import { formatCurrencyBRL } from "../lib/formatters";

interface DealProductsSectionProps {
  dealId: string;
}

export function DealProductsSection({ dealId }: DealProductsSectionProps) {
  const { colors } = useTheme();
  const { data: dealProducts } = useDealProducts(dealId);
  const { data: catalog } = useProducts();
  const { mutate: addProduct } = useAddDealProduct(dealId);
  const { mutate: updateProduct } = useUpdateDealProduct(dealId);
  const { mutate: removeProduct } = useRemoveDealProduct(dealId);
  const [search, setSearch] = useState("");
  const [showCatalog, setShowCatalog] = useState(false);

  const linkedProductIds = new Set((dealProducts ?? []).map((dp) => dp.product_id));
  const availableProducts = (catalog ?? []).filter(
    (p) => !linkedProductIds.has(p.id) && p.name.toLowerCase().includes(search.toLowerCase()),
  );

  const total = (dealProducts ?? []).reduce(
    (sum, dp) => sum + dp.quantity * (dp.unit_price_override ?? dp.product.unit_price),
    0,
  );

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>
          Produtos ({formatCurrencyBRL(total)})
        </Text>
        <Button
          label={showCatalog ? "Fechar" : "+ Produto"}
          variant="secondary"
          onPress={() => setShowCatalog((v) => !v)}
        />
      </View>

      {(dealProducts ?? []).map((dp) => (
        <Card key={dp.id} style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.text, fontWeight: "600" }}>{dp.product.name}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <Text style={{ color: colors.textMuted }}>Qtd.:</Text>
            <Button
              label="-"
              variant="secondary"
              onPress={() => updateProduct({ id: dp.id, quantity: Math.max(1, dp.quantity - 1) })}
            />
            <Text style={{ color: colors.text, minWidth: 24, textAlign: "center" }}>{dp.quantity}</Text>
            <Button label="+" variant="secondary" onPress={() => updateProduct({ id: dp.id, quantity: dp.quantity + 1 })} />
            <Text style={{ color: colors.primary, fontWeight: "600", marginLeft: "auto" }}>
              {formatCurrencyBRL(dp.quantity * (dp.unit_price_override ?? dp.product.unit_price))}
            </Text>
          </View>
          <Text style={{ color: colors.danger, fontSize: 12 }} onPress={() => removeProduct(dp.id)}>
            remover
          </Text>
        </Card>
      ))}

      {showCatalog ? (
        <View style={{ gap: spacing.sm }}>
          <Input placeholder="Buscar no catálogo..." value={search} onChangeText={setSearch} />
          {availableProducts.slice(0, 8).map((product) => (
            <Card
              key={product.id}
              onPress={() => {
                addProduct({ productId: product.id, quantity: 1 });
                setShowCatalog(false);
                setSearch("");
              }}
            >
              <Text style={{ color: colors.text }}>{product.name}</Text>
              <Text style={{ color: colors.textMuted }}>{formatCurrencyBRL(product.unit_price)} / {product.unit}</Text>
            </Card>
          ))}
        </View>
      ) : null}
    </View>
  );
}
