import React from "react";
import { useRouter } from "expo-router";
import { Screen } from "@crm-antena1/ui";
import { useCreateAutomation } from "../../../src/api/automations";
import { AutomationForm, type AutomationFormValues } from "../../../src/components/AutomationForm";
import { useSession } from "../../../src/lib/SessionProvider";

export default function NovaAutomacaoScreen() {
  const router = useRouter();
  const { profile } = useSession();
  const { mutateAsync: createAutomation, isPending } = useCreateAutomation();

  async function handleSubmit(values: AutomationFormValues) {
    const automation = await createAutomation({
      name: values.name,
      triggerType: values.triggerType,
      condition: values.condition,
      actions: values.actions,
      createdBy: profile?.id ?? null,
    });
    router.replace(`/automacoes/${automation.id}`);
  }

  return (
    <Screen scroll>
      <AutomationForm onSubmit={handleSubmit} submitLabel="Criar automação" submitting={isPending} />
    </Screen>
  );
}
