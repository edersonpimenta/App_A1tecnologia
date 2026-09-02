import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "../ThemeProvider";
import { radii, spacing, typography } from "../theme";
import type { LeadClassification } from "@crm-antena1/core";

interface BadgeProps {
  label: string;
  tone?: "neutral" | "success" | "warning" | "danger" | LeadClassification;
}

export function Badge({ label, tone = "neutral" }: BadgeProps) {
  const { colors } = useTheme();

  const toneColor: Record<NonNullable<BadgeProps["tone"]>, string> = {
    neutral: colors.textMuted,
    success: colors.success,
    warning: colors.warning,
    danger: colors.danger,
    quente: colors.quente,
    morno: colors.morno,
    frio: colors.frio,
  };

  const color = toneColor[tone];

  return (
    <View style={[styles.badge, { backgroundColor: `${color}22`, borderColor: color }]}>
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  label: {
    fontSize: typography.size.xs,
    fontWeight: "600",
  },
});
