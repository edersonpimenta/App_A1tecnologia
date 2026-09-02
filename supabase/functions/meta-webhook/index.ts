// ============================================================================
// meta-webhook — Fase 8
//
// Recebe mensagens inbound de WhatsApp, Instagram e Facebook Messenger em
// tempo real (webhook da Meta) e grava direto em conversations/messages —
// fecha o loop que a Fase 6 deixou manual ("Nova conversa" só existia
// porque não havia recebimento automático ainda).
//
// Um único endpoint atende os 3 canais: a Meta permite assinar WhatsApp
// Business Account, Página (Messenger) e Instagram no mesmo App/webhook
// URL, e o corpo de cada evento já diz de qual produto veio (`object`).
//
// A normalização do payload (parseWebhookPayload) e a verificação de
// assinatura (verifySignature) replicam de propósito
// packages/core/src/channels/parseMetaWebhookPayload.ts e
// verifyMetaWebhookSignature.ts — essas duas são a referência testada
// (Vitest); esta Edge Function roda em Deno e é publicada separadamente do
// resto do monorepo, então não há um jeito direto de importar o pacote
// pnpm daqui. Se mudar uma, mude a outra.
//
// NÃO TESTADO CONTRA A META DE VERDADE: sem um App/WABA/Página reais para
// configurar o webhook e disparar eventos, só validei a lógica lendo o
// contrato documentado da Meta e espelhando os testes que já existem para
// a versão pura em packages/core. Ver README, "Configuração obrigatória —
// Fase 8".
// ============================================================================

import { createClient } from "jsr:@supabase/supabase-js@2";

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function verifySignature(rawBody: string, signatureHeader: string | null, appSecret: string): Promise<boolean> {
  if (!signatureHeader?.startsWith("sha256=")) return false;
  const expectedHex = signatureHeader.slice("sha256=".length);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(appSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
  const actualHex = toHex(signature);
  if (actualHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < actualHex.length; i++) diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  return diff === 0;
}

interface InboundMessage {
  channel: "whatsapp" | "instagram" | "facebook";
  externalContactId: string;
  externalThreadId: string;
  externalMessageId: string;
  body: string | null;
  mediaUrl: string | null;
  timestamp: string;
}

// deno-lint-ignore no-explicit-any
function parseWebhookPayload(payload: any): InboundMessage[] {
  const result: InboundMessage[] = [];
  if (!payload || typeof payload !== "object") return result;

  if (payload.object === "whatsapp_business_account") {
    for (const entry of payload.entry ?? []) {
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
  } else if (payload.object === "page" || payload.object === "instagram") {
    const channel = payload.object === "instagram" ? "instagram" : "facebook";
    for (const entry of payload.entry ?? []) {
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
  }

  return result;
}

Deno.serve(async (req) => {
  const url = new URL(req.url);

  // Handshake de verificação (a Meta chama isso ao registrar o webhook).
  if (req.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");
    const expectedToken = Deno.env.get("META_WEBHOOK_VERIFY_TOKEN");

    if (mode === "subscribe" && token && expectedToken && token === expectedToken) {
      return new Response(challenge ?? "", { status: 200 });
    }
    return new Response("Forbidden", { status: 403 });
  }

  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const rawBody = await req.text();
  const appSecret = Deno.env.get("META_APP_SECRET");
  if (!appSecret) return new Response("META_APP_SECRET não configurado", { status: 500 });

  const signatureValid = await verifySignature(rawBody, req.headers.get("X-Hub-Signature-256"), appSecret);
  if (!signatureValid) return new Response("Assinatura inválida", { status: 401 });

  const payload = JSON.parse(rawBody);
  const messages = parseWebhookPayload(payload);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const db = createClient(supabaseUrl, serviceRoleKey);

  for (const message of messages) {
    const { data: existing } = await db
      .from("conversations")
      .select("id")
      .eq("channel", message.channel)
      .eq("external_thread_id", message.externalThreadId)
      .is("deleted_at", null)
      .maybeSingle();

    let conversationId = existing?.id as string | undefined;
    if (!conversationId) {
      const { data: created, error } = await db
        .from("conversations")
        .insert({
          channel: message.channel,
          external_thread_id: message.externalThreadId,
          status: "novo",
        })
        .select("id")
        .single();
      if (error) {
        console.error("Falha ao criar conversa:", error.message);
        continue;
      }
      conversationId = created.id as string;
    }

    await db.from("messages").insert({
      conversation_id: conversationId,
      direction: "inbound",
      body: message.body,
      media_url: message.mediaUrl,
      external_message_id: message.externalMessageId,
      status: "delivered",
      sent_at: message.timestamp,
    });
    await db
      .from("conversations")
      .update({ status: "novo", last_message_at: message.timestamp })
      .eq("id", conversationId);
  }

  return new Response("EVENT_RECEIVED", { status: 200 });
});
