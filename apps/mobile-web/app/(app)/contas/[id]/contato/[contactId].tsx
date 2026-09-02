import React from "react";
import { ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Screen, spacing, useTheme } from "@crm-antena1/ui";
import { ContactForm } from "../../../../../src/components/ContactForm";
import { useContact, useUpdateContact } from "../../../../../src/api/contacts";

export default function EditarContatoScreen() {
  const { id, contactId } = useLocalSearchParams<{ id: string; contactId: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { data: contact, isLoading } = useContact(contactId);
  const { mutate, isPending } = useUpdateContact(contactId ?? "", id ?? "");

  if (isLoading || !contact) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <ContactForm
        initialValues={contact}
        submitLabel="Salvar alterações"
        submitting={isPending}
        onSubmit={(values) => mutate(values, { onSuccess: () => router.back() })}
      />
    </Screen>
  );
}
