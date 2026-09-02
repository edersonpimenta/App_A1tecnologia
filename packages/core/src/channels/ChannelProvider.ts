/**
 * Contrato genérico para canais de comunicação plugáveis (WhatsApp, Instagram,
 * Facebook/Messenger, LinkedIn...). Cada canal implementa esta interface;
 * a caixa de entrada unificada consome apenas este contrato — nunca sabe
 * qual provider concreto está ativo.
 */

export type ChannelKind =
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "linkedin"
  | "email";

export interface ChannelMessage {
  id: string;
  conversationId: string;
  channel: ChannelKind;
  direction: "inbound" | "outbound";
  body: string;
  mediaUrl?: string | null;
  sentAt: string;
  status: "queued" | "sent" | "delivered" | "read" | "failed";
}

export interface ChannelConversation {
  id: string;
  channel: ChannelKind;
  contactId: string | null;
  dealId: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
}

export interface ChannelProvider {
  readonly channel: ChannelKind;
  /** Nome do provider concreto ativo (para logging/telemetria, nunca para a UI decidir comportamento). */
  readonly providerName: string;
  getConversation(conversationId: string): Promise<ChannelConversation | null>;
  listMessages(conversationId: string): Promise<ChannelMessage[]>;
}

/**
 * Assinatura de `supabase.functions.invoke` — injetada nos providers que
 * precisam enviar mensagem de verdade (Cloud API), em vez de cada provider
 * importar o cliente Supabase diretamente. Isso mantém packages/core sem
 * dependência de infraestrutura concreta, e é o que permite que o token de
 * acesso da Meta nunca precise existir no bundle do cliente: quem tem o
 * token é a Edge Function (supabase/functions/send-channel-message), rodando
 * no servidor; o cliente só chama a função autenticado com sua própria
 * sessão, que o SDK do Supabase já anexa sozinho.
 */
export type FunctionsInvoker = (
  functionName: string,
  body: unknown,
) => Promise<{ data: unknown; error: { message: string } | null }>;
