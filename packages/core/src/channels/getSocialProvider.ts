import { FacebookProvider } from "./FacebookProvider";
import { FacebookGraphApiProvider } from "./FacebookGraphApiProvider";
import { InstagramProvider } from "./InstagramProvider";
import { InstagramGraphApiProvider } from "./InstagramGraphApiProvider";
import type { FunctionsInvoker } from "./ChannelProvider";
import type { SocialProvider } from "./SocialProvider";

const cache = new Map<"instagram" | "facebook", SocialProvider>();

/**
 * Fábrica única dos providers de redes sociais — mesmo padrão de
 * getWhatsAppProvider.ts. Modo controlado por EXPO_PUBLIC_SOCIAL_PROVIDER:
 * "mock" (padrão, Fase 6 — registro manual) ou "graph-api" (Fase 8 — envio
 * de verdade via Edge Function, requer Meta Business verificada). `invoke`
 * só é necessário no modo "graph-api".
 */
export function getSocialProvider(
  channel: "instagram" | "facebook",
  env: { EXPO_PUBLIC_SOCIAL_PROVIDER?: string } = process.env as Record<string, string | undefined>,
  invoke?: FunctionsInvoker,
): SocialProvider {
  const cached = cache.get(channel);
  if (cached) return cached;

  const mode = env.EXPO_PUBLIC_SOCIAL_PROVIDER ?? "mock";
  let provider: SocialProvider;

  if (mode === "graph-api") {
    if (!invoke) {
      throw new Error(
        "getSocialProvider: modo graph-api requer um FunctionsInvoker (ex.: supabase.functions.invoke).",
      );
    }
    provider = channel === "instagram" ? new InstagramGraphApiProvider(invoke) : new FacebookGraphApiProvider(invoke);
  } else {
    provider = channel === "instagram" ? new InstagramProvider() : new FacebookProvider();
  }

  cache.set(channel, provider);
  return provider;
}
