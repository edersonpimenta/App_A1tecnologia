import { Linking } from "react-native";
import { getWhatsAppProvider } from "@crm-antena1/core";
import { useCreateActivity } from "../api/activities";
import { findOrCreateConversation, logConversationMessage } from "../api/inbox";
import { supabase } from "../lib/supabase";
import { useSession } from "../lib/SessionProvider";

interface SendWhatsAppParams {
  phone: string;
  freeText?: string;
  templateId?: string;
  variables?: Record<string, string>;
  dealId?: string | null;
  contactId?: string | null;
  organizationId?: string | null;
}

/**
 * Fase A (v1, padrão): abre o wa.me e registra a atividade "WhatsApp
 * enviado" no CRM (registro manual assistido — seção 6.1 do briefing).
 * Fase 8 (EXPO_PUBLIC_WHATSAPP_PROVIDER=cloud-api): envia de verdade via
 * Edge Function — não abre nada (sem wa.me), e a própria Edge Function já
 * registra a conversa/mensagem no banco, então este hook não duplica esse
 * registro nesse modo.
 */
export function useWhatsAppAction() {
  const { profile } = useSession();
  const { mutateAsync: createActivity } = useCreateActivity();

  async function sendWhatsApp(params: SendWhatsAppParams) {
    const provider = getWhatsAppProvider(
      { EXPO_PUBLIC_WHATSAPP_PROVIDER: process.env.EXPO_PUBLIC_WHATSAPP_PROVIDER },
      (name, body) => supabase.functions.invoke(name, { body: body as Record<string, unknown> }),
    );
    const result = await provider.sendMessage({
      to: params.phone,
      freeText: params.freeText,
      templateId: params.templateId,
      variables: params.variables,
      dealId: params.dealId ?? undefined,
      contactId: params.contactId ?? undefined,
    });

    if (result.openUrl) {
      await Linking.openURL(result.openUrl);
    }

    if (profile) {
      await createActivity({
        type: "whatsapp",
        deal_id: params.dealId ?? null,
        contact_id: params.contactId ?? null,
        organization_id: params.organizationId ?? null,
        owner_id: profile.id,
        outcome:
          provider.providerName === "cloud-api"
            ? `Mensagem enviada via WhatsApp: "${result.body}"`
            : "WhatsApp aberto — aguardando registro da resposta",
      });

      // No modo cloud-api a Edge Function já registrou a conversa/mensagem
      // (é ela quem sabe se o envio de fato funcionou) — só o click-to-chat
      // precisa desse registro manual aqui, porque não há round-trip ao
      // servidor para confirmar o envio.
      if (provider.providerName === "click-to-chat" && (params.contactId ?? params.dealId)) {
        const conversation = await findOrCreateConversation({
          channel: "whatsapp",
          contactId: params.contactId ?? null,
          dealId: params.dealId ?? null,
          createdBy: profile.id,
        });
        await logConversationMessage({
          conversationId: conversation.id,
          direction: "outbound",
          body: result.body,
          createdBy: profile.id,
        });
      }
    }

    return result;
  }

  return { sendWhatsApp };
}
