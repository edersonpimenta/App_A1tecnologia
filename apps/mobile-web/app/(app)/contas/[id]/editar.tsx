import React from "react";
import { ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Screen, spacing, useTheme } from "@crm-antena1/ui";
import { OrganizationForm } from "../../../../src/components/OrganizationForm";
import { useOrganization, useUpdateOrganization } from "../../../../src/api/organizations";

export default function EditarOrganizacaoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { data: organization, isLoading } = useOrganization(id);
  const { mutate, isPending } = useUpdateOrganization(id ?? "");

  if (isLoading || !organization) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <OrganizationForm
        initialValues={organization}
        submitLabel="Salvar alterações"
        submitting={isPending}
        onSubmit={(values) => mutate(values, { onSuccess: () => router.back() })}
      />
    </Screen>
  );
}
