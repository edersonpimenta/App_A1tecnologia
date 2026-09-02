-- ============================================================================
-- 0012: funções públicas (RPC) para links sem login — proposta rastreável e
-- portal do cliente (acompanhamento da implantação, versão simples).
--
-- Em vez de abrir políticas de RLS amplas para o papel "anon" nas tabelas
-- reais (o que exporia todas as linhas), expomos apenas estas funções
-- SECURITY DEFINER, que retornam somente os campos necessários e sempre
-- filtram pelo token do link.
-- ============================================================================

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
  organization_name text
)
language sql
security definer
set search_path = public
as $$
  select
    p.id, p.version, p.status, p.scope, p.capex_value, p.opex_value,
    p.discount_pct, p.file_url, p.valid_until, o.name as organization_name
  from public.proposals p
  join public.deals d on d.id = p.deal_id
  join public.organizations o on o.id = d.organization_id
  where p.public_token = p_token and p.deleted_at is null;
$$;

revoke all on function public.get_proposal_by_token(uuid) from public;
grant execute on function public.get_proposal_by_token(uuid) to anon, authenticated;

create function public.record_proposal_view(p_token uuid, p_ip text default null, p_user_agent text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_proposal_id uuid;
begin
  select id into v_proposal_id from public.proposals where public_token = p_token and deleted_at is null;
  if v_proposal_id is not null then
    insert into public.proposal_views (proposal_id, ip_address, user_agent)
    values (v_proposal_id, p_ip, p_user_agent);
  end if;
end;
$$;

revoke all on function public.record_proposal_view(uuid, text, text) from public;
grant execute on function public.record_proposal_view(uuid, text, text) to anon, authenticated;

-- --- Portal do cliente (implantação) ---------------------------------------

create function public.get_implementation_status_by_token(p_token uuid)
returns table (
  organization_name text,
  stage implementation_stage,
  planned_end_date date,
  checklist_total integer,
  checklist_done integer
)
language sql
security definer
set search_path = public
as $$
  select
    o.name as organization_name,
    ip.stage,
    ip.planned_end_date,
    count(ici.id)::int as checklist_total,
    count(ici.id) filter (where ici.done)::int as checklist_done
  from public.implementation_projects ip
  join public.deals d on d.id = ip.deal_id
  join public.organizations o on o.id = d.organization_id
  left join public.installation_checklists ic on ic.implementation_project_id = ip.id
  left join public.installation_checklist_items ici on ici.checklist_id = ic.id
  where ip.public_token = p_token and ip.deleted_at is null
  group by o.name, ip.stage, ip.planned_end_date;
$$;

revoke all on function public.get_implementation_status_by_token(uuid) from public;
grant execute on function public.get_implementation_status_by_token(uuid) to anon, authenticated;

-- Termo de aceite digital assinado pelo cliente (tablet/celular), sem login.
-- v1 usa aceite simples: nome + documento + IP + timestamp + hash do
-- conteúdo do termo (ver seção 5.8/5.5 do briefing — sem provedor pago).
create function public.sign_acceptance_term(
  p_token uuid,
  p_signer_name text,
  p_signer_document text,
  p_document_hash text,
  p_ip text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project_id uuid;
  v_new_id uuid;
begin
  select id into v_project_id
  from public.implementation_projects
  where public_token = p_token and deleted_at is null;

  if v_project_id is null then
    raise exception 'Projeto de implantação não encontrado para este link.';
  end if;

  insert into public.acceptance_terms (
    implementation_project_id, signer_name, signer_document, accepted_ip, document_hash
  )
  values (v_project_id, p_signer_name, p_signer_document, p_ip, p_document_hash)
  returning id into v_new_id;

  return v_new_id;
end;
$$;

revoke all on function public.sign_acceptance_term(uuid, text, text, text, text) from public;
grant execute on function public.sign_acceptance_term(uuid, text, text, text, text) to anon, authenticated;
