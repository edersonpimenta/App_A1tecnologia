import type { InstallationServiceType } from "../types/entities";

/**
 * Itens padrão do checklist de instalação por tipo de serviço — seção 5.8
 * do briefing ("checklist de instalação por tipo de serviço... com
 * evidência fotográfica por item"). RASCUNHO — mesmo aviso do checklist de
 * visita técnica (Fase 3): a Antena1 deve revisar/ajustar contra o que já
 * usa em campo. Servem só para popular uma checklist nova; depois de
 * criada, os itens já viram linhas próprias em installation_checklist_items
 * e podem ser editados independente do template.
 */
export const INSTALLATION_CHECKLIST_TEMPLATES: Record<InstallationServiceType, string[]> = {
  gpon: [
    "Lançamento de fibra até a sala técnica",
    "Instalação e configuração da OLT",
    "Fusão e certificação das fibras",
    "Instalação das ONTs por UH",
    "Teste de potência óptica (dBm) em cada ONT",
    "Configuração de VLAN/perfil de banda",
    "Teste de velocidade em pelo menos 3 UHs",
  ],
  wifi: [
    "Instalação dos APs conforme projeto de cobertura",
    "Configuração de SSID e perfis de rede",
    "Teste de roaming entre APs",
    "Medição de sinal pós-instalação",
    "Teste de capacidade com múltiplos dispositivos simultâneos",
  ],
  iptv: [
    "Instalação dos set-top boxes",
    "Configuração dos canais/pacote contratado",
    "Teste de sinal em todas as TVs",
    "Configuração do guia de programação",
  ],
  cftv: [
    "Instalação das câmeras nos pontos definidos",
    "Configuração do NVR/gravação",
    "Teste de visualização remota",
    "Ajuste de ângulo e foco de cada câmera",
  ],
  telefonia: [
    "Instalação do PABX/gateway",
    "Configuração dos ramais",
    "Teste de chamadas internas e externas",
    "Configuração do correio de voz",
  ],
  cabeamento: [
    "Lançamento do cabeamento estruturado",
    "Certificação de cada ponto de rede",
    "Organização e etiquetagem no rack",
    "Teste de continuidade",
  ],
  midia_indoor: [
    "Instalação dos players/telas",
    "Configuração do sistema de gestão de conteúdo",
    "Teste de reprodução de playlist",
    "Configuração de áudio ambiente (se aplicável)",
  ],
};

export const SERVICE_TYPE_LABELS: Record<InstallationServiceType, string> = {
  gpon: "GPON",
  wifi: "Wi-Fi",
  iptv: "IPTV",
  cftv: "CFTV",
  telefonia: "Telefonia",
  cabeamento: "Cabeamento estruturado",
  midia_indoor: "Mídia indoor",
};

export interface ChecklistProgress {
  total: number;
  done: number;
  percent: number;
}

export function calculateChecklistProgress(items: { done: boolean }[]): ChecklistProgress {
  const total = items.length;
  const done = items.filter((item) => item.done).length;
  return { total, done, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}
