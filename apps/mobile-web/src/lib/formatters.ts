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

export const CHANNEL_LABELS: Record<string, string> = {
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  email: "E-mail",
};

export const CONVERSATION_STATUS_LABELS: Record<string, string> = {
  novo: "Novo",
  respondido: "Respondido",
  ignorado: "Ignorado",
};

export const SLA_LABELS: Record<string, string> = {
  sem_pendencia: "Em dia",
  atencao: "Atenção",
  estourado: "SLA estourado",
};

export function formatRelativeTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value).getTime();
  if (Number.isNaN(date)) return "—";
  const diffMinutes = Math.floor((Date.now() - date) / 60000);
  if (diffMinutes < 1) return "agora";
  if (diffMinutes < 60) return `${diffMinutes} min`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d`;
}

export function getCurrentReferenceMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}

export function formatReferenceMonth(referenceMonth: string): string {
  const date = new Date(`${referenceMonth}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return referenceMonth;
  return date.toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
}

export const AUTOMATION_RUN_STATUS_LABELS: Record<string, string> = {
  sucesso: "Sucesso",
  erro: "Erro",
  ignorado: "Ignorado",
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
