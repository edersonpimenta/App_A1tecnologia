import React from "react";
import { Tabs } from "expo-router";
import { useTheme } from "@crm-antena1/ui";

export default function TabsLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Pipeline" }} />
      <Tabs.Screen name="contas" options={{ title: "Contas" }} />
      <Tabs.Screen name="atividades" options={{ title: "Atividades" }} />
      <Tabs.Screen name="inbox" options={{ title: "Caixa de Entrada" }} />
      <Tabs.Screen name="mais" options={{ title: "Mais" }} />
    </Tabs>
  );
}
