import React from "react";
import { ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Screen, spacing, useTheme } from "@crm-antena1/ui";
import { ProductForm } from "../../../src/components/ProductForm";
import { useProduct, useUpdateProduct } from "../../../src/api/products";

export default function EditarProdutoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { data: product, isLoading } = useProduct(id);
  const { mutate, isPending } = useUpdateProduct(id ?? "");

  if (isLoading || !product) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <ProductForm
        initialValues={product}
        submitLabel="Salvar alterações"
        submitting={isPending}
        onSubmit={(values) => mutate(values, { onSuccess: () => router.back() })}
      />
    </Screen>
  );
}
