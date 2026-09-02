import { FacebookProvider } from "./FacebookProvider";
import { InstagramProvider } from "./InstagramProvider";
import type { SocialProvider } from "./SocialProvider";

const cache = new Map<"instagram" | "facebook", SocialProvider>();

/**
 * Fábrica única dos providers de redes sociais — mesmo padrão de
 * getWhatsAppProvider.ts. Hoje sempre devolve o stub em modo mock (ver
 * SocialProvider.ts); quando a Meta Business for verificada, a troca para
 * a implementação real acontece só aqui.
 */
export function getSocialProvider(channel: "instagram" | "facebook"): SocialProvider {
  const cached = cache.get(channel);
  if (cached) return cached;

  const provider = channel === "instagram" ? new InstagramProvider() : new FacebookProvider();
  cache.set(channel, provider);
  return provider;
}
