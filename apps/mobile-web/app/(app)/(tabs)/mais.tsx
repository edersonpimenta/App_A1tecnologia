import React from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Badge, Button, Card, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { useSession } from "../../../src/lib/SessionProvider";
import { SyncStatusCard } from "../../../src/components/SyncStatusCard";

const WHATSAPP_MODE = process.env.EXPO_PUBLIC_WHATSAPP_PROVIDER ?? "click-to-chat";
const SOCIAL_MODE = process.env.EXPO_PUBLIC_SOCIAL_PROVIDER ?? "mock";

/** Lido só de variáveis de ambiente — nunca chama a Graph API pra "checar status". */
const CHANNEL_STATUS = [
  ["WhatsApp", WHATSAPP_MODE === "cloud-api" ? "Cloud API" : "Click-to-chat", WHATSAPP_MODE === "cloud-api"],
  ["Instagram", SOCIAL_MODE === "graph-api" ? "Graph API" : "Registro manual", SOCIAL_MODE === "graph-api"],
  ["Facebook", SOCIAL_MODE === "graph-api" ? "Graph API" : "Registro manual", SOCIAL_MODE === "graph-api"],
] as const;

export default function MaisScreen() {
  const { profile, signOut } = useSession();
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <Screen scroll>
      <View style={{ gap: spacing.md }}>
        <Card>
          <Text style={{ color: colors.text, fontWeight: "700" }}>
            {profile?.full_name ?? "Usuário"}
          </Text>
          <Text style={{ color: colors.textMuted }}>{profile?.email}</Text>
          <Text style={{ color: colors.accent, marginTop: spacing.xs }}>
            Papel: {profile?.role ?? "carregando..."}
          </Text>
        </Card>

        <Button label="🔍 Busca global" onPress={() => router.push("/busca")} />
        <Button label="📊 Dashboard" variant="secondary" onPress={() => router.push("/dashboard")} />
        <Button label="🎯 Metas" variant="secondary" onPress={() => router.push("/metas")} />
        <Button label="⚙️ Automações" variant="secondary" onPress={() => router.push("/automacoes")} />
        <Button label="📦 Catálogo de produtos" variant="secondary" onPress={() => router.push("/produtos")} />

        <SyncStatusCard />

        <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Integrações</Text>
        <Card style={{ gap: spacing.sm }}>
          {CHANNEL_STATUS.map(([channel, label, isReal]) => (
            <View key={channel} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: colors.text }}>{channel}</Text>
              <Badge label={label} tone={isReal ? "success" : "neutral"} />
            </View>
          ))}
        </Card>

        <Button label="Sair" variant="secondary" onPress={signOut} />
      </View>
    </Screen>
  );
}
