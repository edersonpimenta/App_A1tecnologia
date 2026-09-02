import React, { useState } from "react";
import { Text, View } from "react-native";
import { Card, Input, spacing, useTheme } from "@crm-antena1/ui";
import { useGlobalSearch } from "../api/search";

interface EntityLinkPickerProps {
  label?: string;
  onSelectContact: (contactId: string, name: string) => void;
  onSelectDeal: (dealId: string, title: string) => void;
}

/** Busca genérica de contato/negócio para vincular a uma conversa — reaproveita useGlobalSearch (Fase 1). */
export function EntityLinkPicker({
  label = "Vincular a contato ou negócio",
  onSelectContact,
  onSelectDeal,
}: EntityLinkPickerProps) {
  const { colors } = useTheme();
  const [search, setSearch] = useState("");
  const { data: results } = useGlobalSearch(search);

  return (
    <View style={{ gap: spacing.xs }}>
      <Input label={label} placeholder="Buscar contato ou negócio..." value={search} onChangeText={setSearch} />
      {search.trim().length >= 2 ? (
        <View style={{ gap: spacing.xs }}>
          {(results?.contacts ?? []).slice(0, 5).map((contact) => (
            <Card key={`contact-${contact.id}`} onPress={() => onSelectContact(contact.id, contact.name)}>
              <Text style={{ color: colors.text }}>{contact.name}</Text>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                Contato{contact.organization ? ` · ${contact.organization.name}` : ""}
              </Text>
            </Card>
          ))}
          {(results?.deals ?? []).slice(0, 5).map((deal) => (
            <Card key={`deal-${deal.id}`} onPress={() => onSelectDeal(deal.id, deal.title)}>
              <Text style={{ color: colors.text }}>{deal.title}</Text>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                Negócio{deal.organization ? ` · ${deal.organization.name}` : ""}
              </Text>
            </Card>
          ))}
        </View>
      ) : null}
    </View>
  );
}
