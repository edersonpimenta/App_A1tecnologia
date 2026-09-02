import React, { useEffect } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Badge, Button, Card, spacing, useTheme } from "@crm-antena1/ui";
import { useSyncStore } from "../offline/syncStore";
import { refreshSyncCounts, runFullSync } from "../offline/syncEngine";
import { formatDateBR } from "../lib/formatters";

export function SyncStatusCard() {
  const { colors } = useTheme();
  const router = useRouter();
  const { syncing, lastSyncedAt, lastError, pendingCount, conflictCount } = useSyncStore();

  useEffect(() => {
    refreshSyncCounts();
  }, []);

  return (
    <Card style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: colors.text, fontWeight: "700" }}>Sincronização</Text>
        {pendingCount > 0 ? <Badge label={`${pendingCount} pendente(s)`} tone="warning" /> : <Badge label="Em dia" tone="success" />}
      </View>

      <Text style={{ color: colors.textMuted }}>
        {syncing
          ? "Sincronizando..."
          : lastSyncedAt
            ? `Última sincronização: ${formatDateBR(lastSyncedAt)}`
            : "Ainda não sincronizado nesta instalação"}
      </Text>

      {lastError ? <Text style={{ color: colors.danger }}>{lastError}</Text> : null}

      {conflictCount > 0 ? (
        <Button
          label={`⚠️ ${conflictCount} conflito(s) para resolver`}
          variant="danger"
          onPress={() => router.push("/conflitos")}
        />
      ) : null}

      <Button label="Sincronizar agora" variant="secondary" loading={syncing} onPress={() => runFullSync()} />
    </Card>
  );
}
