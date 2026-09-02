export function formatCurrencyBRL(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatDateBR(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

export function formatDaysAgo(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value).getTime();
  if (Number.isNaN(date)) return "—";
  const days = Math.floor((Date.now() - date) / (1000 * 60 * 60 * 24));
  if (days <= 0) return "hoje";
  if (days === 1) return "1 dia";
  return `${days} dias`;
}

export const ORGANIZATION_TYPE_LABELS: Record<string, string> = {
  hotel: "Hotel",
  flat: "Flat",
  resort: "Resort",
  pousada: "Pousada",
  rede_hoteleira: "Rede hoteleira",
  varejo: "Varejo",
  outro: "Outro",
};

export const DECISION_ROLE_LABELS: Record<string, string> = {
  decisor: "Decisor",
  influenciador: "Influenciador",
  tecnico: "Técnico",
  financeiro: "Financeiro",
  outro: "Outro",
};

export const ACTIVITY_TYPE_LABELS: Record<string, string> = {
  ligacao: "Ligação",
  whatsapp: "WhatsApp",
  email: "E-mail",
  reuniao: "Reunião",
  visita_tecnica: "Visita técnica",
  tarefa: "Tarefa",
};

export const DEAL_SOURCE_LABELS: Record<string, string> = {
  indicacao: "Indicação",
  site: "Site",
  redes_sociais: "Redes sociais",
  evento: "Evento",
  prospeccao_ativa: "Prospecção ativa",
  outro: "Outro",
};

export const IMPLEMENTATION_STAGE_LABELS: Record<string, string> = {
  contrato_assinado: "Contrato assinado",
  planejamento: "Planejamento",
  compra_logistica: "Compra/logística",
  instalacao: "Instalação",
  testes_homologacao: "Testes e homologação",
  entrega_tecnica: "Entrega técnica",
  suporte_garantia: "Suporte/garantia",
};
