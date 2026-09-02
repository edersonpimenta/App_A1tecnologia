import React from "react";
import { Text, View } from "react-native";
import { ChipSelect, Input, spacing, useTheme } from "@crm-antena1/ui";
import type { SiteSurveyField } from "@crm-antena1/core";

interface SiteSurveyFieldInputProps {
  field: SiteSurveyField;
  value: unknown;
  onChange: (value: unknown) => void;
}

const BOOLEAN_OPTIONS = [
  { value: "sim", label: "Sim" },
  { value: "nao", label: "Não" },
];

export function SiteSurveyFieldInput({ field, value, onChange }: SiteSurveyFieldInputProps) {
  const { colors } = useTheme();

  if (field.type === "boolean") {
    return (
      <ChipSelect
        label={field.label}
        options={BOOLEAN_OPTIONS}
        value={value === true ? "sim" : value === false ? "nao" : null}
        onChange={(v) => onChange(v === "sim")}
      />
    );
  }

  if (field.type === "select") {
    return (
      <ChipSelect
        label={field.label}
        options={field.options ?? []}
        value={(value as string) ?? null}
        onChange={onChange}
      />
    );
  }

  return (
    <View style={{ gap: spacing.xs }}>
      <Input
        label={field.unit ? `${field.label} (${field.unit})` : field.label}
        value={value !== undefined && value !== null ? String(value) : ""}
        onChangeText={(text) => onChange(field.type === "number" ? (text === "" ? null : Number(text)) : text)}
        keyboardType={field.type === "number" ? "numeric" : "default"}
        multiline={field.type === "textarea"}
      />
      {field.type === "number" && Number.isNaN(value as number) ? (
        <Text style={{ color: colors.danger, fontSize: 12 }}>Valor inválido</Text>
      ) : null}
    </View>
  );
}
