-- ============================================================================
-- 0009: pós-venda e implantação (funil operacional separado do comercial)
-- ============================================================================

create table public.implementation_projects (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null unique references public.deals (id),
  stage implementation_stage not null default 'contrato_assinado',
  scope text, -- herdado da proposta aceita
  planned_end_date date,
  technical_owner_id uuid references public.profiles (id),
  -- Token do link público de acompanhamento (portal do cliente, versão simples
  -- somente-leitura, sem login — decisão combinada no briefing).
  public_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  deleted_at timestamptz
);

create unique index implementation_projects_public_token_idx
  on public.implementation_projects (public_token);
create trigger set_implementation_projects_updated_at
  before update on public.implementation_projects
  for each row execute procedure public.set_updated_at();

alter table public.attachments
  add constraint attachments_implementation_project_id_fkey
  foreign key (implementation_project_id) references public.implementation_projects (id) on delete cascade;

-- Gera o projeto de implantação automaticamente quando um deal é marcado
-- como Ganho (is_won = true no estágio). Idempotente: não duplica se já existir.
create function public.create_implementation_project_on_deal_won()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  stage_is_won boolean;
begin
  select is_won into stage_is_won from public.pipeline_stages where id = new.stage_id;

  if stage_is_won and (old.stage_id is distinct from new.stage_id) then
    insert into public.implementation_projects (deal_id, created_by)
    values (new.id, new.owner_id)
    on conflict (deal_id) do nothing;
  end if;

  return new;
end;
$$;

create trigger deals_create_implementation_project
  after update on public.deals
  for each row execute procedure public.create_implementation_project_on_deal_won();

create table public.installation_checklists (
  id uuid primary key default gen_random_uuid(),
  implementation_project_id uuid not null references public.implementation_projects (id) on delete cascade,
  service_type installation_service_type not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles (id)
);

create index installation_checklists_project_idx
  on public.installation_checklists (implementation_project_id);

create table public.installation_checklist_items (
  id uuid primary key default gen_random_uuid(),
  checklist_id uuid not null references public.installation_checklists (id) on delete cascade,
  label text not null,
  position integer not null default 0,
  done boolean not null default false,
  photo_url text,
  done_at timestamptz,
  done_by uuid references public.profiles (id)
);

create index installation_checklist_items_checklist_idx
  on public.installation_checklist_items (checklist_id);

create table public.materials_planned (
  id uuid primary key default gen_random_uuid(),
  implementation_project_id uuid not null references public.implementation_projects (id) on delete cascade,
  product_id uuid not null references public.products (id),
  quantity_planned numeric(12, 2) not null default 0
);

create table public.materials_consumed (
  id uuid primary key default gen_random_uuid(),
  implementation_project_id uuid not null references public.implementation_projects (id) on delete cascade,
  product_id uuid not null references public.products (id),
  quantity_consumed numeric(12, 2) not null default 0,
  recorded_at timestamptz not null default now(),
  recorded_by uuid references public.profiles (id)
);

create index materials_planned_project_idx on public.materials_planned (implementation_project_id);
create index materials_consumed_project_idx on public.materials_consumed (implementation_project_id);

create table public.occurrences (
  id uuid primary key default gen_random_uuid(),
  implementation_project_id uuid not null references public.implementation_projects (id) on delete cascade,
  description text not null,
  responsible_id uuid references public.profiles (id),
  due_date date,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles (id)
);

create index occurrences_project_idx on public.occurrences (implementation_project_id);

create table public.acceptance_terms (
  id uuid primary key default gen_random_uuid(),
  implementation_project_id uuid not null references public.implementation_projects (id) on delete cascade,
  signer_name text not null,
  signer_document text,
  -- v1: aceite simples (checkbox + IP + timestamp + hash do documento), sem
  -- provedor pago de assinatura eletrônica (decisão combinada no briefing).
  -- ESIGN_PROVIDER=none; interface pronta para ZapSign/Clicksign no futuro.
  accepted_ip text not null,
  accepted_at timestamptz not null default now(),
  document_hash text not null,
  created_by uuid references public.profiles (id)
);

create index acceptance_terms_project_idx on public.acceptance_terms (implementation_project_id);

create table public.maintenance_contracts (
  id uuid primary key default gen_random_uuid(),
  implementation_project_id uuid not null references public.implementation_projects (id),
  organization_id uuid not null references public.organizations (id),
  status maintenance_contract_status not null default 'ativo',
  start_date date not null,
  renewal_date date,
  recurring_value numeric(14, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id)
);

create index maintenance_contracts_org_idx on public.maintenance_contracts (organization_id);
create index maintenance_contracts_renewal_idx on public.maintenance_contracts (renewal_date);
create trigger set_maintenance_contracts_updated_at
  before update on public.maintenance_contracts
  for each row execute procedure public.set_updated_at();
