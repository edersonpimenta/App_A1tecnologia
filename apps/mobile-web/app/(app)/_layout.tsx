import React from "react";
import { View } from "react-native";
import { Redirect, Stack } from "expo-router";
import { useTheme } from "@crm-antena1/ui";
import { useSession } from "../../src/lib/SessionProvider";
import { OfflineBanner } from "../../src/components/OfflineBanner";

/**
 * Stack raiz da área autenticada. O grupo (tabs) fica como uma única tela
 * aqui dentro — telas de detalhe (negócio, organização) são empilhadas por
 * cima da barra de abas em vez de virarem uma aba, como em qualquer app
 * mobile convencional.
 */
export default function AppLayout() {
  const { session, loading } = useSession();
  const { colors } = useTheme();

  if (loading) return null;
  if (!session) return <Redirect href="/(auth)/login" />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <OfflineBanner />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="busca" options={{ title: "Busca" }} />
        <Stack.Screen name="inbox/[id]" options={{ title: "Conversa" }} />
        <Stack.Screen name="inbox/nova" options={{ title: "Nova conversa", presentation: "modal" }} />
        <Stack.Screen name="automacoes/index" options={{ title: "Automações" }} />
        <Stack.Screen name="automacoes/nova" options={{ title: "Nova automação", presentation: "modal" }} />
        <Stack.Screen name="automacoes/[id]" options={{ title: "Automação" }} />
        <Stack.Screen name="metas" options={{ title: "Metas" }} />
        <Stack.Screen name="dashboard" options={{ title: "Dashboard" }} />
        <Stack.Screen name="conflitos" options={{ title: "Conflitos de sincronização" }} />
        <Stack.Screen name="negocio/novo" options={{ title: "Novo negócio", presentation: "modal" }} />
        <Stack.Screen name="negocio/[id]" options={{ title: "Negócio" }} />
        <Stack.Screen name="visita/nova" options={{ title: "Nova visita técnica" }} />
        <Stack.Screen name="visita/[surveyId]" options={{ title: "Visita técnica" }} />
        <Stack.Screen name="produtos/index" options={{ title: "Catálogo de produtos" }} />
        <Stack.Screen name="produtos/novo" options={{ title: "Novo produto", presentation: "modal" }} />
        <Stack.Screen name="produtos/[id]" options={{ title: "Editar produto", presentation: "modal" }} />
        <Stack.Screen name="proposta/[id]" options={{ title: "Proposta" }} />
        <Stack.Screen name="implantacao/[id]" options={{ title: "Implantação" }} />
        <Stack.Screen name="contas/novo" options={{ title: "Nova organização", presentation: "modal" }} />
        <Stack.Screen name="contas/[id]/index" options={{ title: "Organização" }} />
        <Stack.Screen
          name="contas/[id]/editar"
          options={{ title: "Editar organização", presentation: "modal" }}
        />
        <Stack.Screen
          name="contas/[id]/contato-novo"
          options={{ title: "Novo contato", presentation: "modal" }}
        />
        <Stack.Screen
          name="contas/[id]/contato/[contactId]"
          options={{ title: "Editar contato", presentation: "modal" }}
        />
      </Stack>
    </View>
  );
}
