import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "../ThemeProvider";
import { radii, spacing, typography } from "../theme";

interface ProgressBarProps {
  label: string;
  /** 0-100, ou null quando não há meta definida para essa dimensão. */
  percentage: number | null;
  valueLabel?: string;
}

export function ProgressBar({ label, percentage, valueLabel }: ProgressBarProps) {
  const { colors } = useTheme();
  const color = percentage === null ? colors.textMuted : percentage >= 100 ? colors.success : colors.primary;

  return (
    <View style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={{ color: colors.text, fontSize: typography.size.sm }}>{label}</Text>
        <Text style={{ color: colors.textMuted, fontSize: typography.size.sm }}>
          {percentage === null ? "sem meta" : `${percentage}%${valueLabel ? ` · ${valueLabel}` : ""}`}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.border }]}>
        <View
          style={[
            styles.fill,
            { width: `${percentage ?? 0}%`, backgroundColor: color },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 8,
    borderRadius: radii.pill,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: radii.pill,
  },
});
