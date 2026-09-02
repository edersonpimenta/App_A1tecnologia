import React, { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Button, Card, Screen, spacing, useTheme } from "@crm-antena1/ui";
import {
  listConflicts,
  resolveConflictKeepLocal,
  resolveConflictKeepServer,
  type SyncConflict,
} from "../../src/offline/conflicts";
import { formatDateBR } from "../../src/lib/formatters";

const FIELD_LABELS: Record<string, string> = {
  title: "Título",
  name: "Nome",
  body: "Nota",
  estimated_value: "Valor estimado",
  stage_id: "Estágio",
  outcome: "Resultado",
};

function summarize(payload: Record<string, unknown>) {
  return Object.entries(payload)
    .filter(([key]) => key in FIELD_LABELS)
    .map(([key, value]) => `${FIELD_LABELS[key]}: ${String(value)}`)
    .join(" · ");
}

export default function ConflitosScreen() {
  const { colors } = useTheme();
  const [conflicts, setConflicts] = useState<SyncConflict[] | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  async function load() {
    setConflicts(await listConflicts());
  }

  useEffect(() => {
    let cancelled = false;
    listConflicts().then((data) => {
      if (!cancelled) setConflicts(data);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleResolve(conflict: SyncConflict, keep: "local" | "server") {
    setResolvingId(conflict.id);
    try {
      if (keep === "local") await resolveConflictKeepLocal(conflict);
      else await resolveConflictKeepServer(conflict);
      await load();
    } finally {
      setResolvingId(null);
    }
  }

  if (!conflicts) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <View style={{ gap: spacing.md }}>
        <Text style={{ color: colors.textMuted }}>
          Estes registros foram editados por você offline e por outra pessoa ao mesmo tempo. Escolha
          qual versão vale.
        </Text>

        {conflicts.length === 0 ? (
          <Text style={{ color: colors.textMuted }}>Nenhum conflito pendente. 🎉</Text>
        ) : null}

        {conflicts.map((conflict) => (
          <Card key={conflict.id} style={{ gap: spacing.sm }}>
            <Text style={{ color: colors.text, fontWeight: "700" }}>
              {conflict.table_name} · {formatDateBR(conflict.created_at)}
            </Text>

            <View style={{ gap: 2 }}>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>Sua versão (offline)</Text>
              <Text style={{ color: colors.text }}>{summarize(conflict.local_payload) || "—"}</Text>
            </View>

            <View style={{ gap: 2 }}>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>Versão do servidor</Text>
              <Text style={{ color: colors.text }}>{summarize(conflict.server_payload) || "—"}</Text>
            </View>

            <Button
              label="Manter minha versão"
              loading={resolvingId === conflict.id}
              onPress={() => handleResolve(conflict, "local")}
            />
            <Button
              label="Usar versão do servidor"
              variant="secondary"
              loading={resolvingId === conflict.id}
              onPress={() => handleResolve(conflict, "server")}
            />
          </Card>
        ))}
      </View>
    </Screen>
  );
}
