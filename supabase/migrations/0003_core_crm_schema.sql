-- ============================================================================
-- 0003: núcleo do CRM — organizações, contatos, funis, negócios, atividades
-- ============================================================================

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  cnpj text,
  type organization_type not null default 'outro',
  units_count integer,
  stores_count integer,
  address text,
  city text,
  state text,
  website text,
  social_links jsonb not null default '{}'::jsonb,
  brand_network text,
  segment text,
  owner_id uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  deleted_at timestamptz
);

create index organizations_owner_id_idx on public.organizations (owner_id);
create index organizations_city_state_idx on public.organizations (city, state);
create index organizations_deleted_at_idx on public.organizations (deleted_at);
create unique index organizations_cnpj_unique_idx
  on public.organizations (cnpj) where cnpj is not null and deleted_at is null;
create trigger set_organizations_updated_at
  before update on public.organizations
  for each row execute procedure public.set_updated_at();

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  job_title text,
  decision_role contact_decision_role not null default 'outro',
  phone text,
  whatsapp text,
  email text,
  linkedin_url text,
  preferred_channel text check (preferred_channel in ('whatsapp', 'email', 'telefone', 'outro')),
  lgpd_opt_in boolean not null default false,
  lgpd_opt_in_at timestamptz,
  owner_id uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  deleted_at timestamptz
);

create index contacts_organization_id_idx on public.contacts (organization_id);
create index contacts_deleted_at_idx on public.contacts (deleted_at);
create trigger set_contacts_updated_at
  before update on public.contacts
  for each row execute procedure public.set_updated_at();

create table public.pipelines (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  is_default boolean not null default false,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  deleted_at timestamptz
);

create trigger set_pipelines_updated_at
  before update on public.pipelines
  for each row execute procedure public.set_updated_at();

create table public.pipeline_stages (
  id uuid primary key default gen_random_uuid(),
  pipeline_id uuid not null references public.pipelines (id) on delete cascade,
  name text not null,
  position integer not null,
  color text not null default '#155787',
  probability integer not null default 0 check (probability between 0 and 100),
  max_days_in_stage integer,
  is_won boolean not null default false,
  is_lost boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  deleted_at timestamptz,
  unique (pipeline_id, position)
);

create index pipeline_stages_pipeline_id_idx on public.pipeline_stages (pipeline_id);
create trigger set_pipeline_stages_updated_at
  before update on public.pipeline_stages
  for each row execute procedure public.set_updated_at();

create table public.deals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  organization_id uuid not null references public.organizations (id),
  pipeline_id uuid not null references public.pipelines (id),
  stage_id uuid not null references public.pipeline_stages (id),
  estimated_value numeric(14, 2),
  final_value numeric(14, 2),
  probability integer check (probability between 0 and 100),
  expected_close_date date,
  source deal_source,
  owner_id uuid not null references public.profiles (id),
  lost_reason text,
  competitor text,
  tags text[] not null default '{}',
  stage_entered_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  deleted_at timestamptz
);

create index deals_organization_id_idx on public.deals (organization_id);
create index deals_pipeline_stage_idx on public.deals (pipeline_id, stage_id);
create index deals_owner_id_idx on public.deals (owner_id);
create index deals_deleted_at_idx on public.deals (deleted_at);
create index deals_expected_close_date_idx on public.deals (expected_close_date);
create trigger set_deals_updated_at
  before update on public.deals
  for each row execute procedure public.set_updated_at();

-- Move de estágio reseta stage_entered_at automaticamente (base para o
-- alerta de "negócio esfriando" na Fase 1).
create function public.touch_deal_stage_entered_at()
returns trigger
language plpgsql
as $$
begin
  if new.stage_id is distinct from old.stage_id then
    new.stage_entered_at = now();
  end if;
  return new;
end;
$$;

create trigger deals_stage_entered_at_trigger
  before update on public.deals
  for each row execute procedure public.touch_deal_stage_entered_at();

-- Múltiplos decisores por negócio (comprador técnico + econômico etc.)
create table public.deal_contacts (
  deal_id uuid not null references public.deals (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  primary key (deal_id, contact_id)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name text not null,
  category text not null,
  unit_price numeric(14, 2) not null default 0,
  unit_cost numeric(14, 2),
  unit text not null default 'un',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  deleted_at timestamptz
);

create index products_category_idx on public.products (category);
create trigger set_products_updated_at
  before update on public.products
  for each row execute procedure public.set_updated_at();

create table public.deal_products (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.deals (id) on delete cascade,
  product_id uuid not null references public.products (id),
  quantity numeric(12, 2) not null default 1,
  unit_price_override numeric(14, 2),
  created_at timestamptz not null default now()
);

create index deal_products_deal_id_idx on public.deal_products (deal_id);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  type activity_type not null,
  deal_id uuid references public.deals (id) on delete cascade,
  contact_id uuid references public.contacts (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete cascade,
  owner_id uuid not null references public.profiles (id),
  due_at timestamptz,
  completed_at timestamptz,
  duration_minutes integer,
  outcome text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  deleted_at timestamptz,
  constraint activities_has_parent check (
    deal_id is not null or contact_id is not null or organization_id is not null
  )
);

create index activities_deal_id_idx on public.activities (deal_id);
create index activities_owner_due_idx on public.activities (owner_id, due_at);
create trigger set_activities_updated_at
  before update on public.activities
  for each row execute procedure public.set_updated_at();

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  body text not null,
  deal_id uuid references public.deals (id) on delete cascade,
  contact_id uuid references public.contacts (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  deleted_at timestamptz,
  constraint notes_has_parent check (
    deal_id is not null or contact_id is not null or organization_id is not null
  )
);

create index notes_deal_id_idx on public.notes (deal_id);
create trigger set_notes_updated_at
  before update on public.notes
  for each row execute procedure public.set_updated_at();

-- Anexos genéricos (Storage). Exatamente um "pai" por anexo.
create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  file_url text not null,
  mime_type text,
  size_bytes bigint,
  organization_id uuid references public.organizations (id) on delete cascade,
  deal_id uuid references public.deals (id) on delete cascade,
  contact_id uuid references public.contacts (id) on delete cascade,
  site_survey_id uuid,
  proposal_id uuid,
  implementation_project_id uuid,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  deleted_at timestamptz,
  constraint attachments_single_parent check (
    (
      (organization_id is not null)::int +
      (deal_id is not null)::int +
      (contact_id is not null)::int +
      (site_survey_id is not null)::int +
      (proposal_id is not null)::int +
      (implementation_project_id is not null)::int
    ) = 1
  )
);

create index attachments_deal_id_idx on public.attachments (deal_id);
create index attachments_organization_id_idx on public.attachments (organization_id);
