import React from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Screen } from "@crm-antena1/ui";
import { ContactForm } from "../../../../src/components/ContactForm";
import { useCreateContact } from "../../../../src/api/contacts";

export default function NovoContatoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { mutate, isPending } = useCreateContact(id ?? "");

  return (
    <Screen scroll>
      <ContactForm
        submitLabel="Adicionar contato"
        submitting={isPending}
        onSubmit={(values) => mutate(values, { onSuccess: () => router.back() })}
      />
    </Screen>
  );
}
