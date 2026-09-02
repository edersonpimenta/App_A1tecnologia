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
