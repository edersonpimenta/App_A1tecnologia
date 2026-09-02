import type { ChannelConversation, ChannelKind, ChannelMessage } from "./ChannelProvider";

export interface SendSocialMessageInput {
  conversationId: string;
  body: string;
}

export interface SendSocialMessageResult {
  success: boolean;
  providerMessageId?: string;
}

/**
 * Contrato para canais de redes sociais (Instagram Direct, Facebook/
 * Messenger) via Meta Graph API. Ainda não implementado de verdade — depende
 * da verificação da Meta Business (pendência confirmada no briefing, seção
 * 8: "Fases 6 e 8 rodam em modo mock até a verificação"). Enquanto isso, a
 * caixa de entrada unificada registra essas conversas manualmente
 * (apps/mobile-web/src/api/inbox.ts) sem passar por este provider — ele
 * existe só como o ponto de extensão já desenhado: quando a Meta Business
 * for verificada, troca-se a implementação aqui e liga-se o webhook de
 * entrada, sem mudar a UI da caixa de entrada.
 */
export interface SocialProvider {
  readonly channel: ChannelKind;
  readonly providerName: string;
  sendMessage(input: SendSocialMessageInput): Promise<SendSocialMessageResult>;
  getConversation(conversationId: string): Promise<ChannelConversation | null>;
  listMessages(conversationId: string): Promise<ChannelMessage[]>;
}
