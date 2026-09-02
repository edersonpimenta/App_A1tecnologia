import type { ChannelKind } from "./ChannelProvider";

export interface InboundWebhookMessage {
  channel: ChannelKind;
  /** Identificador do contato no canal de origem (telefone p/ WhatsApp, PSID/IGSID p/ Messenger/Instagram). */
  externalContactId: string;
  externalThreadId: string;
  externalMessageId: string;
  body: string | null;
  mediaUrl: string | null;
  timestamp: string; // ISO 8601
}

interface WhatsAppWebhookBody {
  object: "whatsapp_business_account";
  entry: {
    changes: {
      value: {
        messages?: {
          from: string;
          id: string;
          timestamp: string;
          text?: { body: string };
          image?: { link?: string };
        }[];
      };
    }[];
  }[];
}

interface MessengerWebhookBody {
  object: "page" | "instagram";
  entry: {
    id: string;
    messaging?: {
      sender: { id: string };
      timestamp: number;
      message?: { mid: string; text?: string; attachments?: { payload?: { url?: string } }[] };
    }[];
  }[];
}

/**
 * Normaliza o corpo bruto do webhook da Meta (WhatsApp Cloud API, Messenger
 * ou Instagram — os 3 têm formatos diferentes, mas dá pra assinar todos no
 * mesmo App/webhook URL) em uma lista de mensagens inbound unificada.
 *
 * Pura e testada aqui — a Edge Function (supabase/functions/meta-webhook,
 * Deno) replica esta mesma lógica porque não há um jeito simples de
 * importar packages/core dentro de uma Edge Function sem publicar o
 * pacote; ver comentário lá.
 */
export function parseMetaWebhookPayload(body: unknown): InboundWebhookMessage[] {
  if (!body || typeof body !== "object" || !("object" in body)) return [];
  const objectType = (body as { object: unknown }).object;

  if (objectType === "whatsapp_business_account") {
    return parseWhatsAppPayload(body as WhatsAppWebhookBody);
  }
  if (objectType === "page" || objectType === "instagram") {
    return parseMessengerPayload(body as MessengerWebhookBody, objectType === "instagram" ? "instagram" : "facebook");
  }
  return [];
}

function parseWhatsAppPayload(body: WhatsAppWebhookBody): InboundWebhookMessage[] {
  const result: InboundWebhookMessage[] = [];
  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const message of change.value?.messages ?? []) {
        result.push({
          channel: "whatsapp",
          externalContactId: message.from,
          externalThreadId: message.from,
          externalMessageId: message.id,
          body: message.text?.body ?? null,
          mediaUrl: message.image?.link ?? null,
          timestamp: new Date(Number(message.timestamp) * 1000).toISOString(),
        });
      }
    }
  }
  return result;
}

function parseMessengerPayload(
  body: MessengerWebhookBody,
  channel: "facebook" | "instagram",
): InboundWebhookMessage[] {
  const result: InboundWebhookMessage[] = [];
  for (const entry of body.entry ?? []) {
    for (const event of entry.messaging ?? []) {
      if (!event.message) continue;
      result.push({
        channel,
        externalContactId: event.sender.id,
        externalThreadId: event.sender.id,
        externalMessageId: event.message.mid,
        body: event.message.text ?? null,
        mediaUrl: event.message.attachments?.[0]?.payload?.url ?? null,
        timestamp: new Date(event.timestamp).toISOString(),
      });
    }
  }
  return result;
}
