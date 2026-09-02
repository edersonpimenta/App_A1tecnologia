-- ============================================================================
-- 0004: leads, qualificação e regras de lead scoring
-- ============================================================================

create table public.lead_scoring_rules (
  id boolean primary key default true constraint lead_scoring_rules_singleton check (id),
  weights jsonb not null default '{
    "unitsCount": 25,
    "hasBudget": 20,
    "hasIdentifiedDecisionMaker": 20,
    "timelineUrgent": 15,
    "currentInfraInsufficient": 10,
    "isReferralOrExistingClient": 10
  }'::jsonb,
  quente_threshold integer not null default 70,
  morno_threshold integer not null default 40,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id)
);

comment on table public.lead_scoring_rules is
  'Pesos configuráveis do scoring SDR (migra a lógica da ferramenta atual). Espelha packages/core/src/leadScoring/calculateScore.ts — a Fase 7 lê esta tabela em vez da constante hardcoded.';

insert into public.lead_scoring_rules (id) values (true);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  organization_name text not null,
  contact_name text not null,
  contact_phone text,
  contact_email text,
  units_count integer,
  score integer not null default 0 check (score between 0 and 100),
  classification lead_classification not null default 'frio',
  source deal_source,
  qualification_answers jsonb not null default '{}'::jsonb,
  converted_deal_id uuid references public.deals (id),
  owner_id uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  deleted_at timestamptz
);

create index leads_classification_idx on public.leads (classification);
create index leads_owner_id_idx on public.leads (owner_id);
create trigger set_leads_updated_at
  before update on public.leads
  for each row execute procedure public.set_updated_at();

-- Roteamento round-robin: guarda o último dono atribuído automaticamente
-- por região/produto para distribuir o próximo lead ao vendedor seguinte.
create table public.lead_routing_state (
  routing_key text primary key, -- ex.: 'regiao:RN', 'produto:gpon', 'default'
  last_assigned_owner_id uuid references public.profiles (id),
  updated_at timestamptz not null default now()
);
