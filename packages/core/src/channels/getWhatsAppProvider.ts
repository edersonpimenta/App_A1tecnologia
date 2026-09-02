import { ClickToChatProvider } from "./ClickToChatProvider";
import { CloudApiProvider } from "./CloudApiProvider";
import type { FunctionsInvoker } from "./ChannelProvider";
import type { WhatsAppProvider } from "./WhatsAppProvider";

let cached: WhatsAppProvider | null = null;

/**
 * Fábrica única do provider de WhatsApp usada em toda a aplicação.
 * Controlada por EXPO_PUBLIC_WHATSAPP_PROVIDER — nunca importar
 * ClickToChatProvider/CloudApiProvider diretamente fora daqui.
 *
 * `invoke` só é necessário no modo "cloud-api" (Fase 8) — é
 * `supabase.functions.invoke` do app, injetado pelo chamador para que este
 * pacote não precise depender do cliente Supabase concreto. Ver
 * CloudApiProvider para o porquê de não haver token nenhum aqui.
 */
export function getWhatsAppProvider(
  env: {
    EXPO_PUBLIC_WHATSAPP_PROVIDER?: string;
  } = process.env as Record<string, string | undefined>,
  invoke?: FunctionsInvoker,
): WhatsAppProvider {
  if (cached) return cached;

  const mode = env.EXPO_PUBLIC_WHATSAPP_PROVIDER ?? "click-to-chat";

  if (mode === "cloud-api") {
    if (!invoke) {
      throw new Error(
        "getWhatsAppProvider: modo cloud-api requer um FunctionsInvoker (ex.: supabase.functions.invoke).",
      );
    }
    cached = new CloudApiProvider(invoke);
  } else {
    cached = new ClickToChatProvider();
  }

  return cached;
}
