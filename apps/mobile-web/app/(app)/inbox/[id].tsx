import React, { useState } from "react";
import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { calculateSlaStatus, type ConversationStatus, type Message, type MessageDirection } from "@crm-antena1/core";
import { Badge, Button, Card, ChipSelect, Input, Screen, spacing, useTheme } from "@crm-antena1/ui";
import {
  useAssignConversationToMe,
  useConversation,
  useConversationMessages,
  useLinkConversationEntity,
  useLogMessage,
  useUpdateConversationStatus,
} from "../../../src/api/inbox";
import { EntityLinkPicker } from "../../../src/components/EntityLinkPicker";
import { useSession } from "../../../src/lib/SessionProvider";
import { CHANNEL_LABELS, CONVERSATION_STATUS_LABELS, SLA_LABELS, formatDateBR } from "../../../src/lib/formatters";

const STATUS_TONE: Record<ConversationStatus, "warning" | "success" | "neutral"> = {
  novo: "warning",
  respondido: "success",
  ignorado: "neutral",
};

function MessageBubble({ message }: { message: Message }) {
  const { colors } = useTheme();
  const outbound = message.direction === "outbound";
  return (
    <View style={{ alignItems: outbound ? "flex-end" : "flex-start" }}>
      <View
        style={{
          maxWidth: "80%",
          borderRadius: 12,
          padding: spacing.sm,
          backgroundColor: outbound ? colors.primary : colors.surface,
          borderWidth: outbound ? 0 : 1,
          borderColor: colors.border,
        }}
      >
        <Text style={{ color: outbound ? colors.primaryText : colors.text }}>{message.body}</Text>
      </View>
      <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 2 }}>
        {new Date(message.sent_at).toLocaleString("pt-BR")}
      </Text>
    </View>
  );
}

export default function ConversationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { profile } = useSession();
  const { data: conversation, isLoading } = useConversation(id);
  const { data: messages } = useConversationMessages(id);
  const { mutateAsync: logMessage, isPending: sending } = useLogMessage(id ?? "");
  const { mutateAsync: updateStatus } = useUpdateConversationStatus(id ?? "");
  const { mutateAsync: assignToMe } = useAssignConversationToMe(id ?? "");
  const { mutateAsync: linkEntity } = useLinkConversationEntity(id ?? "");

  const [direction, setDirection] = useState<MessageDirection>("outbound");
  const [body, setBody] = useState("");

  if (isLoading || !conversation) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  const sla = calculateSlaStatus(conversation);

  async function handleSend() {
    if (!body.trim() || !profile) return;
    await logMessage({ direction, body: body.trim(), createdBy: profile.id });
    setBody("");
  }

  return (
    <Screen scroll>
      <View style={{ gap: spacing.md }}>
        <Card style={{ gap: spacing.xs }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: colors.primary, fontWeight: "700" }}>
              {CHANNEL_LABELS[conversation.channel] ?? conversation.channel}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              Última mensagem: {formatDateBR(conversation.last_message_at)}
            </Text>
          </View>
          <Text style={{ color: colors.text }}>
            {conversation.deal_title ?? conversation.contact_name ?? "Sem vínculo com contato/negócio"}
          </Text>
          <View style={{ flexDirection: "row", gap: spacing.xs, flexWrap: "wrap" }}>
            <Badge
              label={CONVERSATION_STATUS_LABELS[conversation.status] ?? conversation.status}
              tone={STATUS_TONE[conversation.status]}
            />
            {sla !== "sem_pendencia" ? (
              <Badge label={SLA_LABELS[sla]} tone={sla === "estourado" ? "danger" : "warning"} />
            ) : null}
          </View>
          <View style={{ flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" }}>
            <Button label="Atribuir a mim" onPress={() => profile && assignToMe(profile.id)} />
            {conversation.status !== "respondido" ? (
              <Button label="Marcar respondido" onPress={() => updateStatus("respondido")} />
            ) : null}
            {conversation.status !== "ignorado" ? (
              <Button label="Ignorar" onPress={() => updateStatus("ignorado")} />
            ) : null}
            {conversation.status !== "novo" ? (
              <Button label="Reabrir" onPress={() => updateStatus("novo")} />
            ) : null}
          </View>
        </Card>

        <EntityLinkPicker
          onSelectContact={(contactId) => linkEntity({ contactId, dealId: null })}
          onSelectDeal={(dealId) => linkEntity({ contactId: null, dealId })}
        />

        <View style={{ gap: spacing.sm }}>
          <Text style={{ color: colors.text, fontWeight: "700" }}>Mensagens</Text>
          <FlatList
            data={messages ?? []}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            contentContainerStyle={{ gap: spacing.sm }}
            ListEmptyComponent={
              <Text style={{ color: colors.textMuted }}>Nenhuma mensagem registrada ainda.</Text>
            }
            renderItem={({ item }) => <MessageBubble message={item} />}
          />
        </View>

        <Card style={{ gap: spacing.sm }}>
          <Text style={{ color: colors.text, fontWeight: "700" }}>Registrar mensagem</Text>
          <ChipSelect
            options={[
              { value: "outbound", label: "Você enviou" },
              { value: "inbound", label: "Cliente enviou" },
            ]}
            value={direction}
            onChange={setDirection}
          />
          <Input placeholder="Texto da mensagem..." value={body} onChangeText={setBody} multiline />
          <Button label="Registrar" onPress={handleSend} disabled={sending || !body.trim()} />
        </Card>
      </View>
    </Screen>
  );
}
