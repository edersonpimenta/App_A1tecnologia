import React from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Button, Card, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { useSession } from "../../../src/lib/SessionProvider";
import { SyncStatusCard } from "../../../src/components/SyncStatusCard";

const UPCOMING = [["WhatsApp Cloud API", "Fase 8"]] as const;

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

        <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>
          Módulos em construção
        </Text>
        {UPCOMING.map(([label, phase]) => (
          <Card key={label}>
            <Text style={{ color: colors.text }}>{label}</Text>
            <Text style={{ color: colors.textMuted, marginTop: 2 }}>{phase}</Text>
          </Card>
        ))}

        <Button label="Sair" variant="secondary" onPress={signOut} />
      </View>
    </Screen>
  );
}
