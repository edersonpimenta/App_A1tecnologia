import React, { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Card, Input, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { useGlobalSearch } from "../../src/api/search";
import { formatCurrencyBRL } from "../../src/lib/formatters";

export default function BuscaScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [term, setTerm] = useState("");
  const { data, isFetching } = useGlobalSearch(term);

  return (
    <Screen scroll>
      <View style={{ gap: spacing.md }}>
        <Input
          label="Buscar"
          placeholder="Organização, contato ou negócio..."
          value={term}
          onChangeText={setTerm}
          autoFocus
        />

        {isFetching ? <ActivityIndicator color={colors.primary} /> : null}

        {data ? (
          <>
            {data.organizations.length > 0 ? (
              <View style={{ gap: spacing.sm }}>
                <Text style={{ color: colors.text, fontWeight: "700" }}>Organizações</Text>
                {data.organizations.map((org) => (
                  <Card key={org.id} onPress={() => router.push(`/contas/${org.id}`)}>
                    <Text style={{ color: colors.text }}>{org.name}</Text>
                  </Card>
                ))}
              </View>
            ) : null}

            {data.contacts.length > 0 ? (
              <View style={{ gap: spacing.sm }}>
                <Text style={{ color: colors.text, fontWeight: "700" }}>Contatos</Text>
                {data.contacts.map((contact) => (
                  <Card
                    key={contact.id}
                    onPress={() => router.push(`/contas/${contact.organization_id}/contato/${contact.id}`)}
                  >
                    <Text style={{ color: colors.text }}>{contact.name}</Text>
                    <Text style={{ color: colors.textMuted }}>{contact.organization?.name}</Text>
                  </Card>
                ))}
              </View>
            ) : null}

            {data.deals.length > 0 ? (
              <View style={{ gap: spacing.sm }}>
                <Text style={{ color: colors.text, fontWeight: "700" }}>Negócios</Text>
                {data.deals.map((deal) => (
                  <Card key={deal.id} onPress={() => router.push(`/negocio/${deal.id}`)}>
                    <Text style={{ color: colors.text }}>{deal.title}</Text>
                    <Text style={{ color: colors.textMuted }}>
                      {deal.organization?.name} · {formatCurrencyBRL(deal.estimated_value)}
                    </Text>
                  </Card>
                ))}
              </View>
            ) : null}

            {data.organizations.length === 0 && data.contacts.length === 0 && data.deals.length === 0 ? (
              <Text style={{ color: colors.textMuted }}>Nada encontrado para "{term}".</Text>
            ) : null}
          </>
        ) : null}
      </View>
    </Screen>
  );
}
