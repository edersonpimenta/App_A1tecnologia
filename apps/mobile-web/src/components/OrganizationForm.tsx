import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button, ChipSelect, Input, spacing, useTheme } from "@crm-antena1/ui";
import type { OrganizationType } from "@crm-antena1/core";
import type { OrganizationInput } from "../api/organizations";
import { ORGANIZATION_TYPE_LABELS } from "../lib/formatters";

const TYPE_OPTIONS = Object.entries(ORGANIZATION_TYPE_LABELS).map(([value, label]) => ({
  value: value as OrganizationType,
  label,
}));

interface OrganizationFormProps {
  initialValues?: Partial<OrganizationInput>;
  submitLabel: string;
  submitting?: boolean;
  onSubmit: (values: Partial<OrganizationInput>) => void;
}

export function OrganizationForm({
  initialValues,
  submitLabel,
  submitting,
  onSubmit,
}: OrganizationFormProps) {
  const { colors } = useTheme();
  const [name, setName] = useState(initialValues?.name ?? "");
  const [type, setType] = useState<OrganizationType>(initialValues?.type ?? "hotel");
  const [cnpj, setCnpj] = useState(initialValues?.cnpj ?? "");
  const [unitsCount, setUnitsCount] = useState(
    initialValues?.units_count != null ? String(initialValues.units_count) : "",
  );
  const [city, setCity] = useState(initialValues?.city ?? "");
  const [state, setState] = useState(initialValues?.state ?? "");
  const [website, setWebsite] = useState(initialValues?.website ?? "");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit() {
    if (!name.trim()) {
      setError("Informe o nome da organização.");
      return;
    }
    setError(null);
    onSubmit({
      name: name.trim(),
      type,
      cnpj: cnpj.trim() || null,
      units_count: unitsCount ? Number(unitsCount) : null,
      city: city.trim() || null,
      state: state.trim() || null,
      website: website.trim() || null,
    });
  }

  return (
    <View style={{ gap: spacing.md }}>
      <Input label="Nome *" value={name} onChangeText={setName} placeholder="Hotel Praia Azul" />
      <ChipSelect label="Tipo" options={TYPE_OPTIONS} value={type} onChange={setType} />
      <Input label="CNPJ" value={cnpj ?? ""} onChangeText={setCnpj} keyboardType="numeric" />
      <Input
        label="Nº de UHs / lojas"
        value={unitsCount}
        onChangeText={setUnitsCount}
        keyboardType="numeric"
      />
      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Input label="Cidade" value={city ?? ""} onChangeText={setCity} />
        </View>
        <View style={{ width: 90 }}>
          <Input label="UF" value={state ?? ""} onChangeText={setState} maxLength={2} autoCapitalize="characters" />
        </View>
      </View>
      <Input label="Site" value={website ?? ""} onChangeText={setWebsite} autoCapitalize="none" />

      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      <Button label={submitLabel} onPress={handleSubmit} loading={submitting} />
    </View>
  );
}
