import { describe, expect, it } from "vitest";
import { verifyMetaWebhookSignature } from "./verifyMetaWebhookSignature";

async function sign(body: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  const hex = Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `sha256=${hex}`;
}

describe("verifyMetaWebhookSignature", () => {
  const secret = "app-secret-de-teste";
  const body = '{"object":"whatsapp_business_account","entry":[]}';

  it("aceita uma assinatura válida", async () => {
    const signature = await sign(body, secret);
    await expect(verifyMetaWebhookSignature(body, signature, secret)).resolves.toBe(true);
  });

  it("rejeita uma assinatura de outro secret", async () => {
    const signature = await sign(body, "outro-secret");
    await expect(verifyMetaWebhookSignature(body, signature, secret)).resolves.toBe(false);
  });

  it("rejeita quando o corpo foi alterado depois de assinado", async () => {
    const signature = await sign(body, secret);
    await expect(verifyMetaWebhookSignature(body + "adulterado", signature, secret)).resolves.toBe(false);
  });

  it("rejeita header ausente ou em formato inesperado", async () => {
    await expect(verifyMetaWebhookSignature(body, null, secret)).resolves.toBe(false);
    await expect(verifyMetaWebhookSignature(body, "sha1=abc", secret)).resolves.toBe(false);
  });
});
