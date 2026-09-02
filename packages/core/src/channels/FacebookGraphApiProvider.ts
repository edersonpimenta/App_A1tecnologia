import type { ChannelConversation, ChannelMessage, FunctionsInvoker } from "./ChannelProvider";
import type { SendSocialMessageInput, SendSocialMessageResult, SocialProvider } from "./SocialProvider";

/**
 * Facebook/Messenger via Meta Graph API — implementação real, Fase 8.
 *
 * Mesma razão de segurança do CloudApiProvider: o token de acesso é um
 * segredo do servidor, nunca do cliente. Este provider só invoca a Edge
 * Function `send-channel-message`. Depende de Meta Business verificada e
 * de uma Página do Facebook configurada — pendência confirmada no
 * briefing. Ver README, "Configuração obrigatória — Fase 8".
 */
export class FacebookGraphApiProvider implements SocialProvider {
  readonly channel = "facebook" as const;
  readonly providerName = "facebook-graph-api" as const;

  constructor(private readonly invoke: FunctionsInvoker) {}

  async sendMessage(input: SendSocialMessageInput): Promise<SendSocialMessageResult> {
    const { data, error } = await this.invoke("send-channel-message", {
      channel: "facebook",
      conversationId: input.conversationId,
      freeText: input.body,
    });
    if (error) return { success: false };
    return data as SendSocialMessageResult;
  }

  async getConversation(_conversationId: string): Promise<ChannelConversation | null> {
    throw new Error("FacebookGraphApiProvider.getConversation ainda não implementado — a caixa de entrada já lê direto do banco.");
  }

  async listMessages(_conversationId: string): Promise<ChannelMessage[]> {
    throw new Error("FacebookGraphApiProvider.listMessages ainda não implementado — a caixa de entrada já lê direto do banco.");
  }
}
