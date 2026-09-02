import { describe, expect, it } from "vitest";
import { parseMetaWebhookPayload } from "./parseMetaWebhookPayload";

describe("parseMetaWebhookPayload", () => {
  it("normaliza uma mensagem de texto do WhatsApp Cloud API", () => {
    const body = {
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  { from: "5584999999999", id: "wamid.123", timestamp: "1735689600", text: { body: "Oi!" } },
                ],
              },
            },
          ],
        },
      ],
    };

    const result = parseMetaWebhookPayload(body);
    expect(result).toEqual([
      {
        channel: "whatsapp",
        externalContactId: "5584999999999",
        externalThreadId: "5584999999999",
        externalMessageId: "wamid.123",
        body: "Oi!",
        mediaUrl: null,
        timestamp: new Date(1735689600 * 1000).toISOString(),
      },
    ]);
  });

  it("normaliza uma mensagem do Instagram (via Messenger Platform)", () => {
    const body = {
      object: "instagram",
      entry: [
        {
          id: "17841400000000000",
          messaging: [
            {
              sender: { id: "123456" },
              timestamp: 1735689600000,
              message: { mid: "mid.abc", text: "Olá, tem disponibilidade?" },
            },
          ],
        },
      ],
    };

    const result = parseMetaWebhookPayload(body);
    expect(result).toEqual([
      {
        channel: "instagram",
        externalContactId: "123456",
        externalThreadId: "123456",
        externalMessageId: "mid.abc",
        body: "Olá, tem disponibilidade?",
        mediaUrl: null,
        timestamp: new Date(1735689600000).toISOString(),
      },
    ]);
  });

  it("normaliza uma mensagem do Facebook Messenger com anexo", () => {
    const body = {
      object: "page",
      entry: [
        {
          id: "999",
          messaging: [
            {
              sender: { id: "789" },
              timestamp: 1735689600000,
              message: {
                mid: "mid.xyz",
                attachments: [{ payload: { url: "https://example.com/foto.jpg" } }],
              },
            },
          ],
        },
      ],
    };

    const result = parseMetaWebhookPayload(body);
    expect(result[0].channel).toBe("facebook");
    expect(result[0].mediaUrl).toBe("https://example.com/foto.jpg");
    expect(result[0].body).toBeNull();
  });

  it("ignora eventos que não são mensagem (ex.: status de entrega) e payloads desconhecidos", () => {
    expect(parseMetaWebhookPayload({ object: "whatsapp_business_account", entry: [{ changes: [{ value: {} }] }] })).toEqual(
      [],
    );
    expect(parseMetaWebhookPayload({ object: "page", entry: [{ id: "1", messaging: [{ sender: { id: "1" }, timestamp: 1 }] }] })).toEqual(
      [],
    );
    expect(parseMetaWebhookPayload({ object: "algo_desconhecido" })).toEqual([]);
    expect(parseMetaWebhookPayload(null)).toEqual([]);
  });
});
