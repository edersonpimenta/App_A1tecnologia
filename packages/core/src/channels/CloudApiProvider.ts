import type { ChannelConversation, ChannelMessage, FunctionsInvoker } from "./ChannelProvider";
import type {
  SendMessageInput,
  SendMessageResult,
  WhatsAppProvider,
  WhatsAppTemplate,
} from "./WhatsAppProvider";

/**
 * Fase 8: WhatsApp Business Cloud API (Meta), oficial.
 *
 * O envio de verdade acontece do lado do servidor — a Edge Function
 * `send-channel-message` (supabase/functions/) — nunca aqui: um token de
 * acesso da Cloud API é um segredo, e este código roda no bundle do
 * cliente (Expo web/Android). Passar o token para o construtor, como o
 * stub original desta classe fazia, teria vazado o segredo no bundle
 * assim que a Fase 8 "implementasse de verdade" — corrigido aqui: este
 * provider só sabe *invocar* a Edge Function (via `FunctionsInvoker`,
 * tipicamente `supabase.functions.invoke`, que já anexa a sessão do
 * usuário sozinho), nunca fala com a Graph API diretamente.
 *
 * Depende de Meta Business verificada + WhatsApp Business Account
 * configurada — pendência confirmada no briefing (seção 8). Ver README,
 * "Configuração obrigatória — Fase 8".
 */
export class CloudApiProvider implements WhatsAppProvider {
  readonly providerName = "cloud-api" as const;

  constructor(private readonly invoke: FunctionsInvoker) {}

  async sendMessage(input: SendMessageInput): Promise<SendMessageResult> {
    const { data, error } = await this.invoke("send-channel-message", {
      channel: "whatsapp",
      to: input.to,
      templateId: input.templateId,
      variables: input.variables,
      freeText: input.freeText,
      dealId: input.dealId ?? null,
      contactId: input.contactId ?? null,
    });

    if (error) {
      return { success: false, body: input.freeText ?? "" };
    }

    const result = data as { success: boolean; body: string; providerMessageId?: string };
    return result;
  }

  async getConversation(_conversationId: string): Promise<ChannelConversation | null> {
    throw new Error("CloudApiProvider.getConversation ainda não implementado — a caixa de entrada já lê direto do banco.");
  }

  async getTemplates(): Promise<WhatsAppTemplate[]> {
    const { data, error } = await this.invoke("send-channel-message", { channel: "whatsapp", action: "list_templates" });
    if (error) throw new Error(error.message);
    return data as WhatsAppTemplate[];
  }

  async listMessages(_conversationId: string): Promise<ChannelMessage[]> {
    throw new Error("CloudApiProvider.listMessages ainda não implementado — a caixa de entrada já lê direto do banco.");
  }
}
