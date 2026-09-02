import type { ChannelConversation, ChannelMessage } from "./ChannelProvider";
import type { SendSocialMessageInput, SendSocialMessageResult, SocialProvider } from "./SocialProvider";

/**
 * Facebook/Messenger via Meta Graph API — STUB (modo mock).
 *
 * Ver SocialProvider.ts: depende da verificação da Meta Business, ainda
 * pendente conforme o briefing. Até lá, todas as operações lançam erro; a
 * caixa de entrada registra conversas do Facebook manualmente.
 */
export class FacebookProvider implements SocialProvider {
  readonly channel = "facebook" as const;
  readonly providerName = "facebook-mock" as const;

  async sendMessage(_input: SendSocialMessageInput): Promise<SendSocialMessageResult> {
    throw new Error(
      "FacebookProvider ainda não implementado — requer Meta Business verificada (modo mock, registro manual).",
    );
  }

  async getConversation(_conversationId: string): Promise<ChannelConversation | null> {
    throw new Error("FacebookProvider ainda não implementado (modo mock).");
  }

  async listMessages(_conversationId: string): Promise<ChannelMessage[]> {
    throw new Error("FacebookProvider ainda não implementado (modo mock).");
  }
}
