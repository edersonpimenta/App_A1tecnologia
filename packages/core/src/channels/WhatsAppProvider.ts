import type { ChannelConversation, ChannelMessage } from "./ChannelProvider";

export interface WhatsAppTemplate {
  id: string;
  name: string;
  /** Corpo com variáveis no formato {{nome}}, {{hotel}}, {{valor_proposta}}, {{link_proposta}} */
  body: string;
  variables: string[];
}

export interface SendMessageInput {
  /** Telefone em E.164, ex: +5584999999999 */
  to: string;
  templateId?: string;
  variables?: Record<string, string>;
  freeText?: string;
  dealId?: string | null;
  contactId?: string | null;
}

export interface SendMessageResult {
  success: boolean;
  /** Presente apenas quando o provider consegue confirmar entrega (Cloud API). Ausente no click-to-chat. */
  providerMessageId?: string;
  /** URL wa.me a abrir, quando o provider for click-to-chat. */
  openUrl?: string;
  /** Texto final (template preenchido ou freeText) — usado para registrar a mensagem na caixa de entrada unificada. */
  body: string;
}

/**
 * Interface única consumida pela UI da caixa de entrada e pelas automações,
 * independente da fase (A: click-to-chat, B: Cloud API). Trocar de fase é
 * trocar a variável de ambiente EXPO_PUBLIC_WHATSAPP_PROVIDER — nunca a UI.
 */
export interface WhatsAppProvider {
  readonly providerName: "click-to-chat" | "cloud-api";
  sendMessage(input: SendMessageInput): Promise<SendMessageResult>;
  getConversation(conversationId: string): Promise<ChannelConversation | null>;
  getTemplates(): Promise<WhatsAppTemplate[]>;
  listMessages(conversationId: string): Promise<ChannelMessage[]>;
}
