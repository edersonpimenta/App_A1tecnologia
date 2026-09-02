/**
 * Tipos de domínio espelhando o schema em supabase/migrations.
 *
 * Estes tipos são mantidos manualmente na Fase 0. A partir da Fase 1,
 * considerar substituir por tipos gerados via
 * `supabase gen types typescript --local` para evitar divergência do schema.
 */
import type { UserRole } from "./roles";
import type { ChannelKind } from "../channels/ChannelProvider";

export interface BaseEntity {
  id: string;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  deleted_at: string | null;
}

export interface Profile {
  id: string; // = auth.users.id
  full_name: string;
  email: string;
  role: UserRole;
  phone: string | null;
  avatar_url: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export type OrganizationType =
  | "hotel"
  | "flat"
  | "resort"
  | "pousada"
  | "rede_hoteleira"
  | "varejo"
  | "outro";

export interface Organization extends BaseEntity {
  name: string;
  cnpj: string | null;
  type: OrganizationType;
  units_count: number | null; // nº de UHs
  stores_count: number | null; // nº de lojas (varejo)
  address: string | null;
  city: string | null;
  state: string | null;
  website: string | null;
  social_links: Record<string, string> | null;
  brand_network: string | null;
  segment: string | null;
  owner_id: string | null;
}

export type ContactDecisionRole =
  | "decisor"
  | "influenciador"
  | "tecnico"
  | "financeiro"
  | "outro";

export interface Contact extends BaseEntity {
  organization_id: string;
  name: string;
  job_title: string | null;
  decision_role: ContactDecisionRole;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  linkedin_url: string | null;
  preferred_channel: "whatsapp" | "email" | "telefone" | "outro" | null;
  lgpd_opt_in: boolean;
  lgpd_opt_in_at: string | null;
  owner_id: string | null;
}

export interface Pipeline extends BaseEntity {
  name: string;
  is_default: boolean;
  archived: boolean;
}

export interface PipelineStage extends BaseEntity {
  pipeline_id: string;
  name: string;
  position: number;
  color: string;
  probability: number; // 0-100
  max_days_in_stage: number | null;
  is_won: boolean;
  is_lost: boolean;
}

export type DealSourceType =
  | "indicacao"
  | "site"
  | "redes_sociais"
  | "evento"
  | "prospeccao_ativa"
  | "outro";

export interface Deal extends BaseEntity {
  title: string;
  organization_id: string;
  pipeline_id: string;
  stage_id: string;
  estimated_value: number | null;
  final_value: number | null;
  probability: number | null;
  expected_close_date: string | null;
  source: DealSourceType | null;
  owner_id: string;
  lost_reason: string | null;
  competitor: string | null;
  tags: string[];
  stage_entered_at: string;
}

export type ActivityType =
  | "ligacao"
  | "whatsapp"
  | "email"
  | "reuniao"
  | "visita_tecnica"
  | "tarefa";

export interface Activity extends BaseEntity {
  type: ActivityType;
  deal_id: string | null;
  contact_id: string | null;
  organization_id: string | null;
  owner_id: string;
  due_at: string | null;
  completed_at: string | null;
  duration_minutes: number | null;
  outcome: string | null;
  notes: string | null;
}

export interface Product extends BaseEntity {
  sku: string;
  name: string;
  category: string;
  unit_price: number;
  unit_cost: number | null;
  unit: string;
  active: boolean;
}

export interface DealProduct {
  id: string;
  deal_id: string;
  product_id: string;
  quantity: number;
  unit_price_override: number | null;
  created_at: string;
}

export type ProposalStatus = "rascunho" | "enviada" | "em_analise" | "aceita" | "recusada";

export interface Proposal extends BaseEntity {
  deal_id: string;
  version: number;
  status: ProposalStatus;
  scope: string | null;
  capex_value: number | null;
  opex_value: number | null;
  discount_pct: number;
  margin_pct: number | null;
  file_url: string | null;
  public_token: string;
  sent_at: string | null;
  valid_until: string | null;
  include_architecture_comparison: boolean;
}

export interface ProposalProduct {
  id: string;
  proposal_id: string;
  product_id: string | null;
  product_name: string;
  category: string | null;
  quantity: number;
  unit_price: number;
  unit_cost: number | null;
  created_at: string;
}

export interface Note extends BaseEntity {
  body: string;
  deal_id: string | null;
  contact_id: string | null;
  organization_id: string | null;
}

export interface Attachment {
  id: string;
  file_name: string;
  file_url: string; // caminho no Storage (bucket privado) — gerar signed URL para abrir
  mime_type: string | null;
  size_bytes: number | null;
  organization_id: string | null;
  deal_id: string | null;
  contact_id: string | null;
  site_survey_id: string | null;
  proposal_id: string | null;
  implementation_project_id: string | null;
  created_at: string;
  created_by: string | null;
  deleted_at: string | null;
}

export type LeadClassification = "quente" | "morno" | "frio";

export interface Lead extends BaseEntity {
  organization_name: string;
  contact_name: string;
  contact_phone: string | null;
  contact_email: string | null;
  score: number;
  classification: LeadClassification;
  source: DealSourceType | null;
  converted_deal_id: string | null;
  owner_id: string | null;
}

export type ImplementationStage =
  | "contrato_assinado"
  | "planejamento"
  | "compra_logistica"
  | "instalacao"
  | "testes_homologacao"
  | "entrega_tecnica"
  | "suporte_garantia";

export const IMPLEMENTATION_STAGES: ImplementationStage[] = [
  "contrato_assinado",
  "planejamento",
  "compra_logistica",
  "instalacao",
  "testes_homologacao",
  "entrega_tecnica",
  "suporte_garantia",
];

export interface ImplementationProject extends BaseEntity {
  deal_id: string;
  stage: ImplementationStage;
  scope: string | null;
  planned_end_date: string | null;
  technical_owner_id: string | null;
  public_token: string; // usado no portal do cliente (link público de acompanhamento)
}

export type InstallationServiceType =
  | "gpon"
  | "wifi"
  | "iptv"
  | "cftv"
  | "telefonia"
  | "cabeamento"
  | "midia_indoor";

export interface InstallationChecklist {
  id: string;
  implementation_project_id: string;
  service_type: InstallationServiceType;
  created_at: string;
  created_by: string | null;
}

export interface InstallationChecklistItem {
  id: string;
  checklist_id: string;
  label: string;
  position: number;
  done: boolean;
  photo_url: string | null;
  done_at: string | null;
  done_by: string | null;
}

export interface MaterialPlanned {
  id: string;
  implementation_project_id: string;
  product_id: string;
  quantity_planned: number;
}

export interface MaterialConsumed {
  id: string;
  implementation_project_id: string;
  product_id: string;
  quantity_consumed: number;
  recorded_at: string;
  recorded_by: string | null;
}

export interface Occurrence {
  id: string;
  implementation_project_id: string;
  description: string;
  responsible_id: string | null;
  due_date: string | null;
  resolved_at: string | null;
  created_at: string;
  created_by: string | null;
}

export interface AcceptanceTerm extends BaseEntity {
  implementation_project_id: string;
  signer_name: string;
  signer_document: string | null;
  accepted_ip: string;
  accepted_at: string;
  document_hash: string;
}

export type MaintenanceContractStatus = "ativo" | "suspenso" | "cancelado";

export interface MaintenanceContract {
  id: string;
  implementation_project_id: string;
  organization_id: string;
  status: MaintenanceContractStatus;
  start_date: string;
  renewal_date: string | null;
  recurring_value: number | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
}

export type ConversationStatus = "novo" | "respondido" | "ignorado";

export interface Conversation extends BaseEntity {
  channel: ChannelKind;
  contact_id: string | null;
  deal_id: string | null;
  external_thread_id: string | null;
  status: ConversationStatus;
  assigned_to: string | null;
  last_message_at: string | null;
}

export type MessageDirection = "inbound" | "outbound";
export type MessageStatus = "queued" | "sent" | "delivered" | "read" | "failed";

export interface Message {
  id: string;
  conversation_id: string;
  direction: MessageDirection;
  body: string | null;
  media_url: string | null;
  external_message_id: string | null;
  status: MessageStatus;
  sent_at: string;
  created_by: string | null;
}

export type AutomationTriggerType =
  | "lead_criado"
  | "deal_parado"
  | "deal_estagio_mudou"
  | "proposta_aceita"
  | "deal_perdido"
  | "aniversario_contrato";

export type AutomationConditionOperator = "eq" | "neq" | "gt" | "lt" | "contains";

export interface AutomationConditionRule {
  field: string;
  operator: AutomationConditionOperator;
  value: string | number | boolean;
}

export interface AutomationCondition {
  rules: AutomationConditionRule[];
}

export type AutomationActionType = "criar_atividade";

export interface AutomationAction {
  type: AutomationActionType;
  activityType?: string;
  outcome?: string;
  dueInDays?: number | null;
}

export interface Automation {
  id: string;
  name: string;
  trigger_type: AutomationTriggerType;
  trigger_config: Record<string, unknown>;
  condition: AutomationCondition;
  actions: AutomationAction[];
  active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  deleted_at: string | null;
}

export type AutomationRunStatus = "sucesso" | "erro" | "ignorado";

export interface AutomationRun {
  id: string;
  automation_id: string;
  status: AutomationRunStatus;
  context: Record<string, unknown>;
  error_message: string | null;
  ran_at: string;
}

export interface Goal {
  id: string;
  owner_id: string;
  reference_month: string; // sempre dia 1 do mês, formato YYYY-MM-DD
  target_value: number | null;
  target_deals_count: number | null;
  target_activities_count: number | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
}
