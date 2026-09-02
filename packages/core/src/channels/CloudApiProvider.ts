import type { ChannelConversation, ChannelMessage } from "./ChannelProvider";
import type {
  SendMessageInput,
  SendMessageResult,
  WhatsAppProvider,
  WhatsAppTemplate,
} from "./WhatsAppProvider";

/**
 * Fase 8: WhatsApp Business Cloud API (Meta), oficial.
 *
 * STUB — implementação real fica para a Fase 8, quando a Meta Business
 * estiver verificada (pré-requisito confirmado como pendente no briefing).
 * A assinatura já é final: quando implementado, basta trocar
 * EXPO_PUBLIC_WHATSAPP_PROVIDER=cloud-api que a UI passa a funcionar
 * sem alterações, pois consome apenas WhatsAppProvider.
 */
export class CloudApiProvider implements WhatsAppProvider {
  readonly providerName = "cloud-api" as const;

  constructor(
    private readonly config: {
      accessToken: string;
      phoneNumberId: string;
    },
  ) {}

  async sendMessage(_input: SendMessageInput): Promise<SendMessageResult> {
    throw new Error(
      "CloudApiProvider ainda não implementado (Fase 8) — requer Meta Business verificada.",
    );
  }

  async getConversation(_conversationId: string): Promise<ChannelConversation | null> {
    throw new Error("CloudApiProvider ainda não implementado (Fase 8).");
  }

  async getTemplates(): Promise<WhatsAppTemplate[]> {
    throw new Error("CloudApiProvider ainda não implementado (Fase 8).");
  }

  async listMessages(_conversationId: string): Promise<ChannelMessage[]> {
    throw new Error("CloudApiProvider ainda não implementado (Fase 8).");
  }
}
