-- ============================================================================
-- 0006: propostas comerciais (versionadas, com link rastreável)
-- ============================================================================

create table public.proposals (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.deals (id) on delete cascade,
  version integer not null default 1,
  status proposal_status not null default 'rascunho',
  scope text,
  capex_value numeric(14, 2),
  opex_value numeric(14, 2),
  discount_pct numeric(5, 2) not null default 0,
  margin_pct numeric(5, 2),
  file_url text,
  public_token uuid not null default gen_random_uuid(),
  sent_at timestamptz,
  valid_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  deleted_at timestamptz,
  unique (deal_id, version)
);

create index proposals_deal_id_idx on public.proposals (deal_id);
create unique index proposals_public_token_idx on public.proposals (public_token);
create trigger set_proposals_updated_at
  before update on public.proposals
  for each row execute procedure public.set_updated_at();

-- Rastreamento de abertura do link público ("cliente visualizou a proposta").
create table public.proposal_views (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals (id) on delete cascade,
  viewed_at timestamptz not null default now(),
  ip_address text,
  user_agent text
);

create index proposal_views_proposal_id_idx on public.proposal_views (proposal_id);

alter table public.attachments
  add constraint attachments_proposal_id_fkey
  foreign key (proposal_id) references public.proposals (id) on delete cascade;
