import React, { useState } from "react";
import { Text, View } from "react-native";
import { Card, Input, spacing, useTheme } from "@crm-antena1/ui";
import { useOrganizations } from "../api/organizations";

interface OrganizationPickerProps {
  value: { id: string; name: string } | null;
  onChange: (organization: { id: string; name: string } | null) => void;
}

export function OrganizationPicker({ value, onChange }: OrganizationPickerProps) {
  const { colors } = useTheme();
  const [search, setSearch] = useState("");
  const { data: organizations } = useOrganizations(search);

  if (value) {
    return (
      <Card>
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>Organização</Text>
        <Text
          style={{ color: colors.primary, fontWeight: "600" }}
          onPress={() => onChange(null)}
        >
          {value.name} (trocar)
        </Text>
      </Card>
    );
  }

  return (
    <View style={{ gap: spacing.xs }}>
      <Input
        label="Organização *"
        placeholder="Buscar organização..."
        value={search}
        onChangeText={setSearch}
      />
      {search.trim() && (organizations ?? []).length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          {(organizations ?? []).slice(0, 6).map((org) => (
            <Card key={org.id} onPress={() => onChange({ id: org.id, name: org.name })}>
              <Text style={{ color: colors.text }}>{org.name}</Text>
            </Card>
          ))}
        </View>
      ) : null}
    </View>
  );
}
