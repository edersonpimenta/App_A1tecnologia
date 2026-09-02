import React from "react";
import { useRouter } from "expo-router";
import { Screen } from "@crm-antena1/ui";
import { OrganizationForm } from "../../../src/components/OrganizationForm";
import { useCreateOrganization } from "../../../src/api/organizations";

export default function NovaOrganizacaoScreen() {
  const router = useRouter();
  const { mutate, isPending } = useCreateOrganization();

  return (
    <Screen scroll>
      <OrganizationForm
        submitLabel="Criar organização"
        submitting={isPending}
        onSubmit={(values) =>
          mutate(values, {
            onSuccess: (org) => router.replace(`/contas/${org.id}`),
          })
        }
      />
    </Screen>
  );
}
