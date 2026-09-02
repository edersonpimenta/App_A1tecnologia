import React from "react";
import { Text, View } from "react-native";
import { useTheme } from "@crm-antena1/ui";
import { useSyncStore } from "../offline/syncStore";

/**
 * Faixa fina e persistente avisando que o app está sem conexão. Os dados
 * continuam totalmente utilizáveis (offline-first) — isto é só um aviso,
 * não um bloqueio.
 */
export function OfflineBanner() {
  const { colors } = useTheme();
  const online = useSyncStore((s) => s.online);
  const pendingCount = useSyncStore((s) => s.pendingCount);

  if (online) return null;

  return (
    <View style={{ backgroundColor: colors.warning, paddingVertical: 4, alignItems: "center" }}>
      <Text style={{ color: "#1A1200", fontSize: 12, fontWeight: "600" }}>
        Sem conexão — trabalhando offline
        {pendingCount > 0 ? ` (${pendingCount} alteração(ões) para enviar)` : ""}
      </Text>
    </View>
  );
}
