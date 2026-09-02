import React, { useState } from "react";
import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { calculateSlaStatus, type ChannelKind, type ConversationStatus } from "@crm-antena1/core";
import { Badge, Button, Card, ChipSelect, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { useConversations, type ConversationWithLabels } from "../../../src/api/inbox";
import {
  CHANNEL_LABELS,
  CONVERSATION_STATUS_LABELS,
  SLA_LABELS,
  formatRelativeTime,
} from "../../../src/lib/formatters";
import { useSession } from "../../../src/lib/SessionProvider";

const CHANNEL_OPTIONS: { value: ChannelKind | ""; label: string }[] = [
  { value: "", label: "Todos os canais" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "email", label: "E-mail" },
];

const STATUS_OPTIONS: { value: ConversationStatus | ""; label: string }[] = [
  { value: "", label: "Todos" },
  { value: "novo", label: "Novo" },
  { value: "respondido", label: "Respondido" },
  { value: "ignorado", label: "Ignorado" },
];

const STATUS_TONE: Record<ConversationStatus, "warning" | "success" | "neutral"> = {
  novo: "warning",
  respondido: "success",
  ignorado: "neutral",
};

function ConversationRow({ item }: { item: ConversationWithLabels }) {
  const router = useRouter();
  const { colors } = useTheme();
  const sla = calculateSlaStatus(item);

  return (
    <Card onPress={() => router.push(`/inbox/${item.id}`)} style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: colors.primary, fontWeight: "700" }}>
          {CHANNEL_LABELS[item.channel] ?? item.channel}
        </Text>
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>
          {formatRelativeTime(item.last_message_at)}
        </Text>
      </View>
      <Text style={{ color: colors.text }}>
        {item.deal_title ?? item.contact_name ?? "Sem vínculo com contato/negócio"}
      </Text>
      <View style={{ flexDirection: "row", gap: spacing.xs }}>
        <Badge label={CONVERSATION_STATUS_LABELS[item.status] ?? item.status} tone={STATUS_TONE[item.status]} />
        {sla !== "sem_pendencia" ? (
          <Badge label={SLA_LABELS[sla]} tone={sla === "estourado" ? "danger" : "warning"} />
        ) : null}
      </View>
    </Card>
  );
}

export default function InboxScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { profile } = useSession();
  const [channel, setChannel] = useState<ChannelKind | "">("");
  const [status, setStatus] = useState<ConversationStatus | "">("");
  const [onlyMine, setOnlyMine] = useState(false);

  const { data: conversations, isLoading } = useConversations({
    channel: channel || null,
    status: status || null,
    assignedTo: onlyMine ? (profile?.id ?? null) : null,
  });

  return (
    <Screen padded={false}>
      <View style={{ padding: spacing.md, gap: spacing.sm }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Caixa de entrada</Text>
          <Button label="+ Nova conversa" onPress={() => router.push("/inbox/nova")} />
        </View>
        <ChipSelect options={CHANNEL_OPTIONS} value={channel} onChange={setChannel} />
        <ChipSelect options={STATUS_OPTIONS} value={status} onChange={setStatus} />
        <ChipSelect
          options={[
            { value: "todas", label: "Todas as conversas" },
            { value: "minhas", label: "Atribuídas a mim" },
          ]}
          value={onlyMine ? "minhas" : "todas"}
          onChange={(value) => setOnlyMine(value === "minhas")}
        />
      </View>

      {isLoading ? (
        <ActivityIndicator style={{ marginTop: spacing.lg }} color={colors.primary} />
      ) : (
        <FlatList
          contentContainerStyle={{ padding: spacing.md, gap: spacing.sm, paddingTop: 0 }}
          data={conversations ?? []}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <Text style={{ color: colors.textMuted, textAlign: "center", marginTop: spacing.lg }}>
              Nenhuma conversa encontrada.
            </Text>
          }
          renderItem={({ item }) => <ConversationRow item={item} />}
        />
      )}
    </Screen>
  );
}
