import React, { useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import type { ChannelKind, MessageDirection } from "@crm-antena1/core";
import { Button, Card, ChipSelect, Input, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { useCreateConversation } from "../../../src/api/inbox";
import { EntityLinkPicker } from "../../../src/components/EntityLinkPicker";
import { useSession } from "../../../src/lib/SessionProvider";

const CHANNEL_OPTIONS: { value: ChannelKind; label: string }[] = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "email", label: "E-mail" },
];

/**
 * Registro manual de uma conversa iniciada fora do sistema — hoje é o único
 * jeito de entrar mensagens de Instagram/Facebook (modo mock, Meta Business
 * ainda não verificada) e de logar uma resposta de WhatsApp recebida fora
 * do fluxo de envio automático.
 */
export default function NovaConversaScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { profile } = useSession();
  const { mutateAsync: createConversation, isPending } = useCreateConversation();

  const [channel, setChannel] = useState<ChannelKind>("whatsapp");
  const [direction, setDirection] = useState<MessageDirection>("inbound");
  const [body, setBody] = useState("");
  const [link, setLink] = useState<{ contactId: string | null; dealId: string | null; label: string } | null>(
    null,
  );

  async function handleCreate() {
    if (!body.trim() || !profile) return;
    const conversation = await createConversation({
      channel,
      contactId: link?.contactId ?? null,
      dealId: link?.dealId ?? null,
      direction,
      body: body.trim(),
      createdBy: profile.id,
    });
    router.replace(`/inbox/${conversation.id}`);
  }

  return (
    <Screen scroll>
      <View style={{ gap: spacing.md }}>
        <ChipSelect label="Canal" options={CHANNEL_OPTIONS} value={channel} onChange={setChannel} />
        <ChipSelect
          label="Quem começou"
          options={[
            { value: "inbound", label: "Cliente enviou primeiro" },
            { value: "outbound", label: "Você enviou primeiro" },
          ]}
          value={direction}
          onChange={setDirection}
        />

        {link ? (
          <Card>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>Vinculado a</Text>
            <Text style={{ color: colors.primary, fontWeight: "600" }} onPress={() => setLink(null)}>
              {link.label} (trocar)
            </Text>
          </Card>
        ) : (
          <EntityLinkPicker
            onSelectContact={(contactId, name) => setLink({ contactId, dealId: null, label: name })}
            onSelectDeal={(dealId, title) => setLink({ contactId: null, dealId, label: title })}
          />
        )}

        <Input
          label="Mensagem *"
          placeholder="Texto da mensagem..."
          value={body}
          onChangeText={setBody}
          multiline
        />

        <Button label="Criar conversa" onPress={handleCreate} disabled={isPending || !body.trim()} />
      </View>
    </Screen>
  );
}
