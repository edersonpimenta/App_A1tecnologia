import React from "react";
import { useRouter } from "expo-router";
import { Screen } from "@crm-antena1/ui";
import { ProductForm } from "../../../src/components/ProductForm";
import { useCreateProduct } from "../../../src/api/products";

export default function NovoProdutoScreen() {
  const router = useRouter();
  const { mutate, isPending } = useCreateProduct();

  return (
    <Screen scroll>
      <ProductForm
        submitLabel="Criar produto"
        submitting={isPending}
        onSubmit={(values) => mutate(values, { onSuccess: () => router.back() })}
      />
    </Screen>
  );
}
