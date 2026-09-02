-- ============================================================================
-- 0014: itens da proposta (snapshot dos produtos por versão)
--
-- deal_products (0003) guarda os produtos "atuais" do negócio — o que o
-- vendedor está negociando agora. Uma proposta é uma FOTO congelada disso
-- num momento (versão N): se o deal_products mudar depois, a proposta já
-- enviada ao cliente não pode mudar junto — por isso proposal_products
-- existe separado, copiando nome/preço no momento da criação da proposta.
-- ============================================================================

alter table public.proposals
  add column include_architecture_comparison boolean not null default false;

comment on column public.proposals.include_architecture_comparison is
  'Inclui no PDF o bloco fixo de comparativo GPON x AP em corredor (seção 5.5 do briefing).';

create table public.proposal_products (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals (id) on delete cascade,
  product_id uuid references public.products (id),
  product_name text not null,
  category text,
  quantity numeric(12, 2) not null default 1,
  unit_price numeric(14, 2) not null default 0,
  unit_cost numeric(14, 2),
  created_at timestamptz not null default now()
);

create index proposal_products_proposal_id_idx on public.proposal_products (proposal_id);

alter table public.proposal_products enable row level security;

create policy proposal_products_select_all on public.proposal_products for select using (public.is_active_user());
create policy proposal_products_write_comercial on public.proposal_products for insert with check (public.is_admin_or_vendedor());
create policy proposal_products_update_comercial on public.proposal_products for update using (public.is_admin_or_vendedor());
create policy proposal_products_delete_comercial on public.proposal_products for delete using (public.is_admin_or_vendedor());

-- A página pública da proposta (get_proposal_by_token) também precisa dos
-- itens — nova função no mesmo espírito das da migration 0012.
create function public.get_proposal_products_by_token(p_token uuid)
returns table (
  product_name text,
  category text,
  quantity numeric,
  unit_price numeric
)
language sql
security definer
set search_path = public
as $$
  select pp.product_name, pp.category, pp.quantity, pp.unit_price
  from public.proposal_products pp
  join public.proposals p on p.id = pp.proposal_id
  where p.public_token = p_token and p.deleted_at is null
  order by pp.created_at asc;
$$;

revoke all on function public.get_proposal_products_by_token(uuid) from public;
grant execute on function public.get_proposal_products_by_token(uuid) to anon, authenticated;

-- get_proposal_by_token (0012) precisa devolver include_architecture_comparison
-- agora que a coluna existe — RETURNS TABLE não aceita CREATE OR REPLACE
-- quando a assinatura muda, então recria do zero.
drop function if exists public.get_proposal_by_token(uuid);

create function public.get_proposal_by_token(p_token uuid)
returns table (
  id uuid,
  version integer,
  status proposal_status,
  scope text,
  capex_value numeric,
  opex_value numeric,
  discount_pct numeric,
  file_url text,
  valid_until date,
  organization_name text,
  include_architecture_comparison boolean
)
language sql
security definer
set search_path = public
as $$
  select
    p.id, p.version, p.status, p.scope, p.capex_value, p.opex_value,
    p.discount_pct, p.file_url, p.valid_until, o.name as organization_name,
    p.include_architecture_comparison
  from public.proposals p
  join public.deals d on d.id = p.deal_id
  join public.organizations o on o.id = d.organization_id
  where p.public_token = p_token and p.deleted_at is null;
$$;

revoke all on function public.get_proposal_by_token(uuid) from public;
grant execute on function public.get_proposal_by_token(uuid) to anon, authenticated;
