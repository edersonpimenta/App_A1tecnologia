/** URL pública do app (PWA hospedado) — usada para montar o link
 * rastreável da proposta. Configure em .env (ver .env.example). */
export function getAppBaseUrl(): string {
  return process.env.EXPO_PUBLIC_APP_BASE_URL ?? "https://crm.antena1.com.br";
}

export function getProposalPublicUrl(token: string): string {
  return `${getAppBaseUrl()}/p/${token}`;
}

/** Portal do cliente — link público de acompanhamento da implantação
 * (versão simples decidida no briefing: sem login). */
export function getImplementationPortalUrl(token: string): string {
  return `${getAppBaseUrl()}/portal/${token}`;
}
