-- ============================================================================
-- 0005: visita técnica digital (checklist GPON de 12 seções)
-- ============================================================================

create table public.site_surveys (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.deals (id) on delete cascade,
  organization_id uuid not null references public.organizations (id),
  -- Estrutura livre em JSONB para as 12 seções do checklist técnico-comercial
  -- GPON existente (evita 12 tabelas rígidas; a Fase 3 define o schema JSON
  -- exato a partir do checklist já usado pela Antena1).
  sections jsonb not null default '{}'::jsonb,
  responsible_id uuid not null references public.profiles (id),
  signature_url text,
  signed_at timestamptz,
  synced_at timestamptz, -- preenchido quando um registro feito offline é sincronizado
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  deleted_at timestamptz
);

create index site_surveys_deal_id_idx on public.site_surveys (deal_id);
create trigger set_site_surveys_updated_at
  before update on public.site_surveys
  for each row execute procedure public.set_updated_at();

create table public.site_survey_photos (
  id uuid primary key default gen_random_uuid(),
  site_survey_id uuid not null references public.site_surveys (id) on delete cascade,
  section_key text not null,
  photo_url text not null,
  latitude double precision,
  longitude double precision,
  taken_at timestamptz not null default now(),
  created_by uuid references public.profiles (id)
);

create index site_survey_photos_survey_id_idx on public.site_survey_photos (site_survey_id);

alter table public.attachments
  add constraint attachments_site_survey_id_fkey
  foreign key (site_survey_id) references public.site_surveys (id) on delete cascade;
