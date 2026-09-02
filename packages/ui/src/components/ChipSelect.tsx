import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useTheme } from "../ThemeProvider";
import { MIN_TOUCH_TARGET, radii, spacing, typography } from "../theme";

export interface ChipSelectOption<T extends string> {
  value: T;
  label: string;
}

interface ChipSelectProps<T extends string> {
  label?: string;
  options: ChipSelectOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
}

/**
 * Seletor de opção única em formato de chips horizontais roláveis — evita
 * depender de um <select> nativo (que não existe em RN) para os poucos
 * campos de enum do CRM (tipo de organização, papel na decisão, etc.).
 */
export function ChipSelect<T extends string>({ label, options, value, onChange }: ChipSelectProps<T>) {
  const { colors } = useTheme();

  return (
    <View style={{ gap: spacing.xs }}>
      {label ? (
        <Text style={{ color: colors.text, fontSize: typography.size.sm, fontWeight: "600" }}>
          {label}
        </Text>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => onChange(option.value)}
                style={{
                  minHeight: MIN_TOUCH_TARGET,
                  paddingHorizontal: spacing.md,
                  justifyContent: "center",
                  borderRadius: radii.pill,
                  borderWidth: 1,
                  borderColor: selected ? colors.primary : colors.border,
                  backgroundColor: selected ? colors.primary : "transparent",
                }}
              >
                <Text
                  style={{
                    color: selected ? colors.primaryText : colors.text,
                    fontSize: typography.size.sm,
                    fontWeight: "600",
                  }}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
