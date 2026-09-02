import React from "react";
import { Pressable, StyleSheet, View, type ViewProps } from "react-native";
import { useTheme } from "../ThemeProvider";
import { radii, spacing } from "../theme";

interface CardProps extends ViewProps {
  onPress?: () => void;
}

export function Card({ style, children, onPress, ...rest }: CardProps) {
  const { colors } = useTheme();
  const cardStyle = [styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, style];

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [cardStyle, { opacity: pressed ? 0.7 : 1 }]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={cardStyle} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    gap: spacing.sm,
  },
});
