-- ============================================================================
-- 0001: extensões e enums base
-- ============================================================================
create extension if not exists pgcrypto;
create extension if not exists "uuid-ossp";

-- Papéis de RBAC (seção 3 do briefing: RBAC enxuto, 3 papéis reais)
create type user_role as enum ('admin_gestor', 'vendedor', 'tecnico');

create type organization_type as enum (
  'hotel', 'flat', 'resort', 'pousada', 'rede_hoteleira', 'varejo', 'outro'
);

create type contact_decision_role as enum (
  'decisor', 'influenciador', 'tecnico', 'financeiro', 'outro'
);

create type deal_source as enum (
  'indicacao', 'site', 'redes_sociais', 'evento', 'prospeccao_ativa', 'outro'
);

create type activity_type as enum (
  'ligacao', 'whatsapp', 'email', 'reuniao', 'visita_tecnica', 'tarefa'
);

create type lead_classification as enum ('quente', 'morno', 'frio');

create type proposal_status as enum (
  'rascunho', 'enviada', 'em_analise', 'aceita', 'recusada'
);

create type conversation_channel as enum (
  'whatsapp', 'instagram', 'facebook', 'linkedin', 'email'
);

create type message_direction as enum ('inbound', 'outbound');

create type installation_service_type as enum (
  'gpon', 'wifi', 'iptv', 'cftv', 'telefonia', 'cabeamento', 'midia_indoor'
);

create type implementation_stage as enum (
  'contrato_assinado',
  'planejamento',
  'compra_logistica',
  'instalacao',
  'testes_homologacao',
  'entrega_tecnica',
  'suporte_garantia'
);

create type maintenance_contract_status as enum ('ativo', 'suspenso', 'cancelado');
