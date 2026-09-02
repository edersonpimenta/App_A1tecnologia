/**
 * Checklist técnico-comercial de visita GPON — 12 seções.
 *
 * RASCUNHO INICIAL — o briefing cita "o checklist já usado pela Antena1"
 * como ativo existente a digitalizar, mas o conteúdo desse documento não
 * foi anexado ao projeto. A estrutura abaixo é uma proposta de boa prática
 * para levantamento técnico de GPON/Wi-Fi/IPTV/CFTV/telefonia em hotelaria,
 * cobrindo o que uma proposta comercial de infraestrutura normalmente
 * precisa. **Precisa ser validada e ajustada contra o formulário real da
 * Antena1** antes de ir para uso em campo — trocar aqui não exige mudar
 * nenhuma tela (o formulário é gerado a partir desta lista).
 */

export type SiteSurveyFieldType = "text" | "textarea" | "number" | "boolean" | "select";

export interface SiteSurveyFieldOption {
  value: string;
  label: string;
}

export interface SiteSurveyField {
  id: string;
  label: string;
  type: SiteSurveyFieldType;
  options?: SiteSurveyFieldOption[];
  unit?: string;
  required?: boolean;
}

export interface SiteSurveySection {
  key: string;
  title: string;
  description?: string;
  fields: SiteSurveyField[];
  allowsPhotos: boolean;
}

export const SITE_SURVEY_SECTIONS: SiteSurveySection[] = [
  {
    key: "dados_gerais",
    title: "1. Dados gerais do empreendimento",
    fields: [
      { id: "nome_empreendimento", label: "Nome do empreendimento", type: "text", required: true },
      { id: "tipo", label: "Tipo", type: "select", options: [
        { value: "hotel", label: "Hotel" },
        { value: "flat", label: "Flat" },
        { value: "resort", label: "Resort" },
        { value: "pousada", label: "Pousada" },
        { value: "outro", label: "Outro" },
      ] },
      { id: "numero_uhs", label: "Nº de UHs (quartos)", type: "number", unit: "UHs" },
      { id: "numero_blocos", label: "Nº de blocos/torres", type: "number" },
      { id: "numero_andares", label: "Nº de andares por bloco", type: "number" },
      { id: "contato_local", label: "Contato no local (nome e cargo)", type: "text" },
    ],
    allowsPhotos: true,
  },
  {
    key: "infraestrutura_civil",
    title: "2. Infraestrutura civil existente",
    fields: [
      { id: "possui_dutos", label: "Há dutos/eletrodutos disponíveis para passagem de fibra", type: "boolean" },
      { id: "possui_shafts", label: "Há shafts verticais entre andares", type: "boolean" },
      { id: "condicao_passagem", label: "Condição geral das passagens de cabo", type: "select", options: [
        { value: "boa", label: "Boa — reaproveitável" },
        { value: "parcial", label: "Parcial — precisa de obra pontual" },
        { value: "ruim", label: "Ruim — obra civil significativa" },
      ] },
      { id: "observacoes_civil", label: "Observações", type: "textarea" },
    ],
    allowsPhotos: true,
  },
  {
    key: "sala_tecnica",
    title: "3. Sala técnica / rack central",
    fields: [
      { id: "possui_sala_tecnica", label: "Existe sala técnica dedicada", type: "boolean" },
      { id: "espaco_disponivel_u", label: "Espaço disponível em rack", type: "number", unit: "U" },
      { id: "climatizacao", label: "Climatização da sala", type: "select", options: [
        { value: "adequada", label: "Adequada" },
        { value: "insuficiente", label: "Insuficiente" },
        { value: "inexistente", label: "Inexistente" },
      ] },
      { id: "energia_estabilizada", label: "Energia estabilizada/nobreak disponível", type: "boolean" },
    ],
    allowsPhotos: true,
  },
  {
    key: "backbone_atual",
    title: "4. Rede backbone existente",
    fields: [
      { id: "ja_possui_fibra", label: "Já existe backbone de fibra óptica instalado", type: "boolean" },
      { id: "tipo_cabeamento_atual", label: "Cabeamento atual predominante", type: "select", options: [
        { value: "fibra", label: "Fibra óptica" },
        { value: "metalico_cat5e", label: "Metálico Cat5e" },
        { value: "metalico_cat6", label: "Metálico Cat6" },
        { value: "nenhum", label: "Nenhum / precário" },
      ] },
      { id: "topologia_atual", label: "Topologia atual (descrição livre)", type: "textarea" },
    ],
    allowsPhotos: true,
  },
  {
    key: "distribuicao_andares",
    title: "5. Distribuição por andar/bloco",
    fields: [
      { id: "uhs_por_andar", label: "Média de UHs por andar", type: "number" },
      { id: "distancia_rack_mais_distante", label: "Distância do ponto mais distante ao rack", type: "number", unit: "m" },
      { id: "observacoes_distribuicao", label: "Observações", type: "textarea" },
    ],
    allowsPhotos: true,
  },
  {
    key: "infraestrutura_eletrica",
    title: "6. Infraestrutura elétrica",
    fields: [
      { id: "tomadas_disponiveis", label: "Tomadas disponíveis nos pontos de instalação", type: "boolean" },
      { id: "aterramento_adequado", label: "Aterramento adequado", type: "boolean" },
      { id: "observacoes_eletrica", label: "Observações", type: "textarea" },
    ],
    allowsPhotos: true,
  },
  {
    key: "wifi_atual",
    title: "7. Cobertura Wi-Fi atual",
    fields: [
      { id: "possui_wifi", label: "Já existe rede Wi-Fi", type: "boolean" },
      { id: "quantidade_aps_atual", label: "Quantidade de APs atuais", type: "number" },
      { id: "pontos_cegos", label: "Há pontos cegos/reclamações de sinal", type: "boolean" },
      { id: "observacoes_wifi", label: "Observações", type: "textarea" },
    ],
    allowsPhotos: true,
  },
  {
    key: "iptv_tv",
    title: "8. TV / IPTV",
    fields: [
      { id: "sistema_tv_atual", label: "Sistema de TV atual", type: "select", options: [
        { value: "iptv", label: "IPTV" },
        { value: "antena_coletiva", label: "Antena coletiva" },
        { value: "operadora_paga", label: "Operadora paga (a cabo/satélite)" },
        { value: "nenhum", label: "Nenhum" },
      ] },
      { id: "quantidade_tvs", label: "Quantidade de TVs", type: "number" },
      { id: "observacoes_tv", label: "Observações", type: "textarea" },
    ],
    allowsPhotos: true,
  },
  {
    key: "telefonia",
    title: "9. Telefonia",
    fields: [
      { id: "sistema_telefonia_atual", label: "Sistema atual", type: "select", options: [
        { value: "pabx_ip", label: "PABX IP" },
        { value: "pabx_analogico", label: "PABX analógico" },
        { value: "nenhum", label: "Nenhum" },
      ] },
      { id: "quantidade_ramais", label: "Quantidade de ramais", type: "number" },
    ],
    allowsPhotos: false,
  },
  {
    key: "cftv",
    title: "10. CFTV",
    fields: [
      { id: "possui_cftv", label: "Já existe CFTV instalado", type: "boolean" },
      { id: "quantidade_cameras_atual", label: "Quantidade de câmeras atuais", type: "number" },
      { id: "pontos_estrategicos", label: "Pontos estratégicos a cobrir (descrição livre)", type: "textarea" },
    ],
    allowsPhotos: true,
  },
  {
    key: "materiais_estimados",
    title: "11. Levantamento de materiais e mão de obra estimada",
    fields: [
      { id: "estimativa_ont", label: "Estimativa de ONTs necessárias", type: "number" },
      { id: "estimativa_ap", label: "Estimativa de APs Wi-Fi necessários", type: "number" },
      { id: "estimativa_dias_obra", label: "Estimativa de dias de obra", type: "number", unit: "dias" },
      { id: "observacoes_materiais", label: "Observações", type: "textarea" },
    ],
    allowsPhotos: false,
  },
  {
    key: "observacoes_gerais",
    title: "12. Observações técnicas gerais e restrições",
    fields: [
      { id: "restricoes_horario", label: "Restrições de horário para obra", type: "text" },
      { id: "restricoes_acesso", label: "Restrições de acesso/ruído", type: "text" },
      { id: "observacoes_finais", label: "Observações finais", type: "textarea" },
    ],
    allowsPhotos: true,
  },
];

export type SiteSurveyAnswers = Record<string, Record<string, unknown>>;

export interface SiteSurveyProgress {
  totalFields: number;
  filledFields: number;
  percent: number;
}

function isFilled(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  return true;
}

/** Progresso de preenchimento do formulário — usado na barra de progresso da UI. */
export function calculateSiteSurveyProgress(answers: SiteSurveyAnswers): SiteSurveyProgress {
  let totalFields = 0;
  let filledFields = 0;

  for (const section of SITE_SURVEY_SECTIONS) {
    const sectionAnswers = answers[section.key] ?? {};
    for (const field of section.fields) {
      totalFields += 1;
      if (isFilled(sectionAnswers[field.id])) filledFields += 1;
    }
  }

  const percent = totalFields === 0 ? 0 : Math.round((filledFields / totalFields) * 100);
  return { totalFields, filledFields, percent };
}
