// ============================================================================
// send-channel-message — Fase 8
//
// Envia uma mensagem de verdade via WhatsApp Cloud API, Instagram Direct ou
// Facebook Messenger (Meta Graph API) e registra o resultado em
// conversations/messages. Roda no servidor (Supabase Edge Function, Deno)
// de propósito: os tokens de acesso da Meta são segredos e NUNCA devem
// existir no bundle do cliente (Expo web/Android) — só aqui, como Supabase
// secrets (`supabase secrets set ...`).
//
// Chamado pelo app via `supabase.functions.invoke("send-channel-message", ...)`,
// que já anexa a sessão do usuário logado como Authorization header —
// validamos essa sessão abaixo antes de gastar uma chamada de API paga.
//
// NÃO TESTADO DE PONTA A PONTA: depende de credenciais reais da Meta
// (WhatsApp Business Account verificada, Página/Instagram vinculados) que
// não existem neste ambiente de desenvolvimento. Ver README, "Configuração
// obrigatória — Fase 8". A lógica de validação/roteamento foi revisada
// cuidadosamente, mas só um teste contra a Graph API real confirma que os
// endpoints/payloads estão exatamente certos — a Meta ocasionalmente muda
// detalhes de versão da API.
// ============================================================================

import { createClient } from "jsr:@supabase/supabase-js@2";

const GRAPH_API_VERSION = "v21.0";

interface SendChannelMessageBody {
  channel: "whatsapp" | "instagram" | "facebook";
  action?: "send" | "list_templates";
  to?: string; // WhatsApp: telefone E.164
  conversationId?: string; // Instagram/Facebook: id da conversa já existente
  contactId?: string | null;
  dealId?: string | null;
  templateId?: string;
  variables?: Record<string, string>;
  freeText?: string;
}

function fillTemplate(body: string, variables: Record<string, string> = {}): string {
  return body.replace(/{{\s*(\w+)\s*}}/g, (_match, key: string) => variables[key] ?? `{{${key}}}`);
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

  // Identifica quem chamou (o SDK do cliente já anexa o JWT da sessão) e
  // confirma que é um dos 4 usuários ativos — nunca confiar em contactId/
  // dealId vindos do corpo sem essa checagem.
  const authHeader = req.headers.get("Authorization");
  const authedClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader ?? "" } },
  });
  const { data: userData, error: userError } = await authedClient.auth.getUser();
  if (userError || !userData.user) return jsonResponse({ error: "Não autenticado" }, 401);

  const db = createClient(supabaseUrl, serviceRoleKey);
  const { data: profile } = await db
    .from("profiles")
    .select("id, active")
    .eq("id", userData.user.id)
    .maybeSingle();
  if (!profile?.active) return jsonResponse({ error: "Usuário inativo" }, 403);

  const body = (await req.json()) as SendChannelMessageBody;

  if (body.channel === "whatsapp" && body.action === "list_templates") {
    return listWhatsAppTemplates();
  }

  try {
    const sendResult = await dispatchSend(body);
    if (!sendResult.success) return jsonResponse(sendResult, 200);

    const conversationId = await logOutboundMessage(db, body, sendResult.body, sendResult.providerMessageId, profile.id);
    return jsonResponse({ ...sendResult, conversationId });
  } catch (err) {
    return jsonResponse({ success: false, error: err instanceof Error ? err.message : String(err) }, 200);
  }
});

async function dispatchSend(
  body: SendChannelMessageBody,
): Promise<{ success: boolean; body: string; providerMessageId?: string; error?: string }> {
  switch (body.channel) {
    case "whatsapp":
      return sendWhatsAppMessage(body);
    case "instagram":
      return sendMessengerPlatformMessage(body, "instagram");
    case "facebook":
      return sendMessengerPlatformMessage(body, "facebook");
    default:
      return { success: false, body: "", error: `Canal desconhecido: ${body.channel}` };
  }
}

async function sendWhatsAppMessage(
  body: SendChannelMessageBody,
): Promise<{ success: boolean; body: string; providerMessageId?: string; error?: string }> {
  const token = Deno.env.get("WHATSAPP_CLOUD_API_TOKEN");
  const phoneNumberId = Deno.env.get("WHATSAPP_CLOUD_API_PHONE_NUMBER_ID");
  if (!token || !phoneNumberId) {
    return { success: false, body: "", error: "WHATSAPP_CLOUD_API_TOKEN/WHATSAPP_CLOUD_API_PHONE_NUMBER_ID não configurados" };
  }
  if (!body.to) return { success: false, body: "", error: "Campo 'to' obrigatório para WhatsApp" };

  // Fora da janela de 24h de atendimento, a Cloud API só aceita templates
  // aprovados (HSM) — texto livre (freeText) só funciona dentro da janela.
  const payload = body.templateId
    ? {
        messaging_product: "whatsapp",
        to: body.to,
        type: "template",
        template: {
          name: body.templateId,
          language: { code: "pt_BR" },
          components: [
            {
              type: "body",
              parameters: Object.values(body.variables ?? {}).map((value) => ({ type: "text", text: value })),
            },
          ],
        },
      }
    : {
        messaging_product: "whatsapp",
        to: body.to,
        type: "text",
        text: { body: body.freeText ?? "" },
      };

  const response = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await response.json();

  if (!response.ok) {
    return { success: false, body: "", error: json?.error?.message ?? `HTTP ${response.status}` };
  }

  const resolvedBody = body.freeText ?? `[template: ${body.templateId}]`;
  return { success: true, body: resolvedBody, providerMessageId: json?.messages?.[0]?.id };
}

async function sendMessengerPlatformMessage(
  body: SendChannelMessageBody,
  channel: "instagram" | "facebook",
): Promise<{ success: boolean; body: string; providerMessageId?: string; error?: string }> {
  const token =
    channel === "instagram" ? Deno.env.get("META_IG_ACCESS_TOKEN") : Deno.env.get("META_PAGE_ACCESS_TOKEN");
  const senderId = channel === "instagram" ? Deno.env.get("META_IG_USER_ID") : Deno.env.get("META_PAGE_ID");
  if (!token || !senderId) {
    return { success: false, body: "", error: `Credenciais de ${channel} não configuradas` };
  }
  if (!body.conversationId) {
    return { success: false, body: "", error: "conversationId obrigatório (é o PSID/IGSID do destinatário)" };
  }
  if (!body.freeText?.trim()) return { success: false, body: "", error: "freeText vazio" };

  // Messenger Platform Send API: fora da janela de 24h, só HSM/tags
  // específicas funcionam — texto livre é para dentro da janela.
  const response = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${senderId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      recipient: { id: body.conversationId },
      message: { text: body.freeText },
    }),
  });
  const json = await response.json();

  if (!response.ok) {
    return { success: false, body: "", error: json?.error?.message ?? `HTTP ${response.status}` };
  }

  return { success: true, body: body.freeText, providerMessageId: json?.message_id };
}

async function listWhatsAppTemplates(): Promise<Response> {
  const token = Deno.env.get("WHATSAPP_CLOUD_API_TOKEN");
  const wabaId = Deno.env.get("WHATSAPP_BUSINESS_ACCOUNT_ID");
  if (!token || !wabaId) {
    return jsonResponse({ error: "WHATSAPP_CLOUD_API_TOKEN/WHATSAPP_BUSINESS_ACCOUNT_ID não configurados" }, 200);
  }

  const response = await fetch(
    `https://graph.facebook.com/${GRAPH_API_VERSION}/${wabaId}/message_templates?fields=name,components,status`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  const json = await response.json();
  if (!response.ok) return jsonResponse({ error: json?.error?.message ?? `HTTP ${response.status}` }, 200);

  // Mapeamento best-effort: pega o componente BODY de cada template
  // aprovado. A Meta não documenta um formato único de {{n}} → nome de
  // variável, então aqui os nomes viram var_1, var_2... — ajustar caso os
  // templates reais precisem de nomes melhores.
  interface MetaTemplate {
    name: string;
    status: string;
    components: { type: string; text?: string }[];
  }
  const templates = ((json?.data ?? []) as MetaTemplate[])
    .filter((t) => t.status === "APPROVED")
    .map((t) => {
      const bodyComponent = t.components.find((c) => c.type === "BODY");
      const text = bodyComponent?.text ?? "";
      const variables = [...text.matchAll(/{{(\d+)}}/g)].map((m) => `var_${m[1]}`);
      return { id: t.name, name: t.name, body: text, variables };
    });

  return jsonResponse(templates);
}

async function logOutboundMessage(
  db: ReturnType<typeof createClient>,
  body: SendChannelMessageBody,
  resolvedBody: string,
  providerMessageId: string | undefined,
  userId: string,
): Promise<string> {
  let conversationId = body.conversationId;

  if (!conversationId) {
    const query = db
      .from("conversations")
      .select("id")
      .eq("channel", body.channel)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(1);
    const { data: existing } = body.contactId
      ? await query.eq("contact_id", body.contactId).maybeSingle()
      : await query.eq("deal_id", body.dealId ?? "").maybeSingle();

    if (existing) {
      conversationId = existing.id as string;
    } else {
      const { data: created, error } = await db
        .from("conversations")
        .insert({
          channel: body.channel,
          contact_id: body.contactId ?? null,
          deal_id: body.dealId ?? null,
          status: "respondido",
          created_by: userId,
        })
        .select("id")
        .single();
      if (error) throw error;
      conversationId = created.id as string;
    }
  }

  const now = new Date().toISOString();
  await db.from("messages").insert({
    conversation_id: conversationId,
    direction: "outbound",
    body: resolvedBody,
    external_message_id: providerMessageId ?? null,
    status: "sent",
    sent_at: now,
    created_by: userId,
  });
  await db.from("conversations").update({ status: "respondido", last_message_at: now }).eq("id", conversationId);

  return conversationId;
}
