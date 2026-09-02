import { ClickToChatProvider } from "./ClickToChatProvider";
import { CloudApiProvider } from "./CloudApiProvider";
import type { WhatsAppProvider } from "./WhatsAppProvider";

let cached: WhatsAppProvider | null = null;

/**
 * Fábrica única do provider de WhatsApp usada em toda a aplicação.
 * Controlada por EXPO_PUBLIC_WHATSAPP_PROVIDER — nunca importar
 * ClickToChatProvider/CloudApiProvider diretamente fora daqui.
 */
export function getWhatsAppProvider(
  env: {
    EXPO_PUBLIC_WHATSAPP_PROVIDER?: string;
    WHATSAPP_CLOUD_API_TOKEN?: string;
    WHATSAPP_CLOUD_API_PHONE_NUMBER_ID?: string;
  } = process.env as Record<string, string | undefined>,
): WhatsAppProvider {
  if (cached) return cached;

  const mode = env.EXPO_PUBLIC_WHATSAPP_PROVIDER ?? "click-to-chat";

  if (mode === "cloud-api") {
    cached = new CloudApiProvider({
      accessToken: env.WHATSAPP_CLOUD_API_TOKEN ?? "",
      phoneNumberId: env.WHATSAPP_CLOUD_API_PHONE_NUMBER_ID ?? "",
    });
  } else {
    cached = new ClickToChatProvider();
  }

  return cached;
}
