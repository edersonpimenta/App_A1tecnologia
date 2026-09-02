-- ============================================================================
-- 0008: automações (motor de workflow) e metas
-- ============================================================================

create table public.automations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  trigger_type text not null, -- ex.: 'lead_criado', 'deal_parado', 'deal_estagio_mudou', 'proposta_aceita', 'deal_perdido', 'aniversario_contrato'
  trigger_config jsonb not null default '{}'::jsonb,
  condition jsonb not null default '{}'::jsonb,
  actions jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  deleted_at timestamptz
);

create trigger set_automations_updated_at
  before update on public.automations
  for each row execute procedure public.set_updated_at();

create table public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  automation_id uuid not null references public.automations (id) on delete cascade,
  status text not null check (status in ('sucesso', 'erro', 'ignorado')),
  context jsonb not null default '{}'::jsonb,
  error_message text,
  ran_at timestamptz not null default now()
);

create index automation_runs_automation_id_idx on public.automation_runs (automation_id, ran_at);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id),
  reference_month date not null, -- sempre dia 1 do mês de referência
  target_value numeric(14, 2),
  target_deals_count integer,
  target_activities_count integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  unique (owner_id, reference_month)
);

create trigger set_goals_updated_at
  before update on public.goals
  for each row execute procedure public.set_updated_at();
