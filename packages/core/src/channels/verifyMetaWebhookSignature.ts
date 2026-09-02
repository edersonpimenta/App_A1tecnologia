function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Verifica o header X-Hub-Signature-256 que a Meta envia em todo POST de
 * webhook: HMAC-SHA256 do corpo bruto da requisição usando o App Secret.
 * Sem isso, qualquer um que descubra a URL do webhook poderia forjar
 * mensagens inbound. Usa Web Crypto (disponível em Deno nativamente e em
 * Node ≥19) — sem dependência de libs de criptografia externas.
 *
 * `signatureHeader` é o valor completo do header, no formato "sha256=<hex>".
 */
export async function verifyMetaWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string,
): Promise<boolean> {
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) return false;
  const expectedHex = signatureHeader.slice("sha256=".length);

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(appSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
  const actualHex = toHex(signature);

  if (actualHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < actualHex.length; i++) {
    diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return diff === 0;
}
