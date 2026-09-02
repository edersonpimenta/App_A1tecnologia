import React from "react";
import { ActivityIndicator, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Screen, spacing, useTheme } from "@crm-antena1/ui";
import { ContactForm } from "../../../../../src/components/ContactForm";
import { LgpdEraseAction } from "../../../../../src/components/LgpdEraseAction";
import { useContact, useUpdateContact } from "../../../../../src/api/contacts";
import { useAnonymizeContact } from "../../../../../src/api/lgpd";
import { useSession } from "../../../../../src/lib/SessionProvider";

export default function EditarContatoScreen() {
  const { id, contactId } = useLocalSearchParams<{ id: string; contactId: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { profile } = useSession();
  const { data: contact, isLoading } = useContact(contactId);
  const { mutate, isPending } = useUpdateContact(contactId ?? "", id ?? "");
  const { mutateAsync: anonymizeContact } = useAnonymizeContact(id ?? "");

  if (isLoading || !contact) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <View style={{ gap: spacing.md }}>
        <ContactForm
          initialValues={contact}
          submitLabel="Salvar alterações"
          submitting={isPending}
          onSubmit={(values) => mutate(values, { onSuccess: () => router.back() })}
        />

        {profile?.role === "admin_gestor" ? (
          <LgpdEraseAction
            entityLabel={contact.name}
            onConfirm={async (reason) => {
              await anonymizeContact({ contactId: contact.id, reason });
              router.back();
            }}
          />
        ) : null}
      </View>
    </Screen>
  );
}
