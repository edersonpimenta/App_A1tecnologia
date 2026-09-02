import { Linking } from "react-native";
import { getWhatsAppProvider } from "@crm-antena1/core";
import { useCreateActivity } from "../api/activities";
import { findOrCreateConversation, logConversationMessage } from "../api/inbox";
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
 * Fase A (v1): abre o wa.me e, em seguida, já registra a atividade
 * "WhatsApp enviado" no CRM (registro manual assistido — seção 6.1 do
 * briefing). Troca para a Cloud API na Fase 8 é só variável de ambiente.
 */
export function useWhatsAppAction() {
  const { profile } = useSession();
  const { mutateAsync: createActivity } = useCreateActivity();

  async function sendWhatsApp(params: SendWhatsAppParams) {
    const provider = getWhatsAppProvider();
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
        outcome: "WhatsApp aberto — aguardando registro da resposta",
      });

      if (params.contactId ?? params.dealId) {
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
