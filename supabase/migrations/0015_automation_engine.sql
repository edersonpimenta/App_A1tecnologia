-- ============================================================================
-- 0015: motor de automações (Fase 7)
-- ============================================================================
--
-- automations/automation_runs já existiam desde a Fase 0 (migration 0008).
-- Esta migration liga a execução de verdade: um avaliador genérico de
-- condição (jsonb) + um executor de ações (hoje só "criar_atividade") +
-- triggers reais para os tipos de gatilho baseados em evento.
--
-- Gatilhos baseados em evento (disparam na hora, via trigger de tabela):
--   deal_estagio_mudou, deal_perdido (trigger em deals)
--   proposta_aceita (trigger em proposals)
--   lead_criado (trigger em leads — ver limitação abaixo)
--
-- Gatilhos baseados em tempo (não têm evento de banco para disparar):
--   deal_parado, aniversario_contrato — avaliados por
--   run_scheduled_automations(), que precisa ser chamada periodicamente.
--   Isso requer a extensão pg_cron habilitada no projeto Supabase (não é
--   algo que uma migration possa fazer sozinha — é configuração do projeto
--   em produção). Ver README, seção "Configuração obrigatória".

-- Avalia uma condição (jsonb) contra um contexto (jsonb, geralmente
-- to_jsonb(NEW) da linha que disparou o gatilho). Sem regras = sempre
-- verdadeiro. Todas as regras são combinadas com E (AND).
create or replace function public.evaluate_automation_condition(condition jsonb, context jsonb)
returns boolean
language plpgsql
as $$
declare
  rule jsonb;
  field_value jsonb;
  rule_value jsonb;
  op text;
begin
  if condition is null or condition -> 'rules' is null
     or jsonb_array_length(condition -> 'rules') = 0 then
    return true;
  end if;

  for rule in select * from jsonb_array_elements(condition -> 'rules') loop
    field_value := context -> (rule ->> 'field');
    rule_value := rule -> 'value';
    op := coalesce(rule ->> 'operator', 'eq');

    if field_value is null then
      return false;
    end if;

    case op
      when 'eq' then
        if field_value is distinct from rule_value then return false; end if;
      when 'neq' then
        if field_value is not distinct from rule_value then return false; end if;
      when 'gt' then
        if not ((field_value #>> '{}')::numeric > (rule_value #>> '{}')::numeric) then return false; end if;
      when 'lt' then
        if not ((field_value #>> '{}')::numeric < (rule_value #>> '{}')::numeric) then return false; end if;
      when 'contains' then
        if position(lower(rule_value #>> '{}') in lower(field_value #>> '{}')) = 0 then return false; end if;
      else
        return false;
    end case;
  end loop;

  return true;
end;
$$;

-- Executa as ações configuradas de uma automação e registra o resultado em
-- automation_runs. p_deal_id/p_contact_id/p_organization_id são o "parent"
-- disponível no contexto que disparou — a ação criar_atividade só roda de
-- fato quando pelo menos um deles existe (activities exige um parent).
create or replace function public.run_automation_actions(
  p_automation_id uuid,
  p_actions jsonb,
  p_context jsonb,
  p_deal_id uuid,
  p_contact_id uuid,
  p_organization_id uuid,
  p_owner_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  action jsonb;
  due_days integer;
  has_parent boolean;
begin
  has_parent := p_deal_id is not null or p_contact_id is not null or p_organization_id is not null;

  if p_actions is null or jsonb_array_length(p_actions) = 0 then
    insert into public.automation_runs (automation_id, status, context)
    values (p_automation_id, 'ignorado', coalesce(p_context, '{}'::jsonb));
    return;
  end if;

  for action in select * from jsonb_array_elements(p_actions) loop
    if (action ->> 'type') = 'criar_atividade' and has_parent then
      due_days := nullif(action ->> 'dueInDays', '')::integer;
      insert into public.activities (
        type, deal_id, contact_id, organization_id, owner_id, due_at, outcome, created_by
      ) values (
        coalesce(action ->> 'activityType', 'tarefa')::activity_type,
        p_deal_id, p_contact_id, p_organization_id,
        coalesce(p_owner_id, (select id from public.profiles where role = 'admin_gestor' and active limit 1)),
        case when due_days is not null then now() + (due_days || ' days')::interval else null end,
        coalesce(action ->> 'outcome', 'Atividade criada automaticamente'),
        p_owner_id
      );
    end if;
  end loop;

  insert into public.automation_runs (automation_id, status, context)
  values (p_automation_id, 'sucesso', coalesce(p_context, '{}'::jsonb));
exception when others then
  insert into public.automation_runs (automation_id, status, context, error_message)
  values (p_automation_id, 'erro', coalesce(p_context, '{}'::jsonb), sqlerrm);
end;
$$;

-- --- deals: deal_estagio_mudou / deal_perdido -------------------------------

create or replace function public.dispatch_deal_automations()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  automation record;
  stage_is_lost boolean;
  ctx jsonb;
  trigger_kind text;
begin
  if old.stage_id is distinct from new.stage_id then
    select is_lost into stage_is_lost from public.pipeline_stages where id = new.stage_id;
    trigger_kind := case when stage_is_lost then 'deal_perdido' else 'deal_estagio_mudou' end;
    ctx := to_jsonb(new);

    for automation in
      select * from public.automations
      where active and trigger_type = trigger_kind and deleted_at is null
    loop
      if public.evaluate_automation_condition(automation.condition, ctx) then
        perform public.run_automation_actions(
          automation.id, automation.actions, ctx, new.id, null, new.organization_id, new.owner_id
        );
      end if;
    end loop;
  end if;

  return new;
end;
$$;

create trigger deals_dispatch_automations
  after update on public.deals
  for each row execute procedure public.dispatch_deal_automations();

-- --- proposals: proposta_aceita ---------------------------------------------

create or replace function public.dispatch_proposal_automations()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  automation record;
  ctx jsonb;
  deal_owner_id uuid;
begin
  if new.status = 'aceita' and (old.status is distinct from new.status) then
    ctx := to_jsonb(new);
    select owner_id into deal_owner_id from public.deals where id = new.deal_id;

    for automation in
      select * from public.automations
      where active and trigger_type = 'proposta_aceita' and deleted_at is null
    loop
      if public.evaluate_automation_condition(automation.condition, ctx) then
        perform public.run_automation_actions(
          automation.id, automation.actions, ctx, new.deal_id, null, null, deal_owner_id
        );
      end if;
    end loop;
  end if;

  return new;
end;
$$;

create trigger proposals_dispatch_automations
  after update on public.proposals
  for each row execute procedure public.dispatch_proposal_automations();

-- --- leads: lead_criado ------------------------------------------------------
--
-- LIMITAÇÃO: um lead recém-criado ainda não tem deal_id/contact_id/
-- organization_id (só ganha isso ao ser convertido) — então a ação
-- criar_atividade não tem a quem vincular e não roda de verdade aqui (ver
-- "has_parent" em run_automation_actions). A automação ainda é avaliada e
-- registrada em automation_runs para fins de auditoria/configuração, mas na
-- prática só é útil para tipos de ação futuros que não exijam um parent
-- (ex.: notificação). Documentado no README.

create or replace function public.dispatch_lead_automations()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  automation record;
  ctx jsonb;
begin
  ctx := to_jsonb(new);

  for automation in
    select * from public.automations
    where active and trigger_type = 'lead_criado' and deleted_at is null
  loop
    if public.evaluate_automation_condition(automation.condition, ctx) then
      perform public.run_automation_actions(automation.id, automation.actions, ctx, null, null, null, new.owner_id);
    end if;
  end loop;

  return new;
end;
$$;

create trigger leads_dispatch_automations
  after insert on public.leads
  for each row execute procedure public.dispatch_lead_automations();

-- --- gatilhos baseados em tempo: deal_parado / aniversario_contrato --------
--
-- Sem evento de banco para disparar sozinhos — precisam ser chamados
-- periodicamente. Ver README para como agendar via pg_cron em produção.

create or replace function public.run_scheduled_automations()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  automation record;
  deal_row record;
  contract_row record;
  ctx jsonb;
begin
  for automation in
    select * from public.automations
    where active and trigger_type = 'deal_parado' and deleted_at is null
  loop
    for deal_row in
      select d.* from public.deals d
      join public.pipeline_stages ps on ps.id = d.stage_id
      where d.deleted_at is null
        and not ps.is_won and not ps.is_lost
        and ps.max_days_in_stage is not null
        and d.stage_entered_at < now() - (ps.max_days_in_stage || ' days')::interval
    loop
      ctx := to_jsonb(deal_row);
      if public.evaluate_automation_condition(automation.condition, ctx) then
        perform public.run_automation_actions(
          automation.id, automation.actions, ctx, deal_row.id, null, deal_row.organization_id, deal_row.owner_id
        );
      end if;
    end loop;
  end loop;

  for automation in
    select * from public.automations
    where active and trigger_type = 'aniversario_contrato' and deleted_at is null
  loop
    for contract_row in
      select * from public.maintenance_contracts
      where status = 'ativo'
        and renewal_date is not null
        and renewal_date between current_date and (current_date + interval '30 days')
    loop
      ctx := to_jsonb(contract_row);
      if public.evaluate_automation_condition(automation.condition, ctx) then
        perform public.run_automation_actions(
          automation.id, automation.actions, ctx, null, null, contract_row.organization_id, null
        );
      end if;
    end loop;
  end loop;
end;
$$;
