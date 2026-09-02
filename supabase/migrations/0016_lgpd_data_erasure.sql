-- ============================================================================
-- 0016: exclusão definitiva de dados pessoais (LGPD, direito de exclusão)
--
-- A Fase 1 já cobria a exclusão reversível (soft delete via deleted_at).
-- Isso aqui é a peça que ficou marcada como pendente desde então: uma
-- rotina de exclusão DEFINITIVA — quando o titular pede para apagar os
-- dados de verdade, não só escondê-los da UI.
--
-- Decisão de design: anonimizar em vez de fazer DELETE físico da linha.
-- Contacts/leads são referenciados por activities, notes, attachments,
-- conversations, deal_contacts — apagar a linha de verdade quebraria esse
-- histórico de negócio (e o próprio audit_log). Sobrescrever os campos de
-- identificação pessoal com placeholders satisfaz o direito de exclusão
-- (LGPD art. 18, V) mantendo a integridade dos registros de negócio —
-- prática padrão em CRMs para esse cenário.
--
-- Limitação documentada (ver README): o trigger de auditoria genérico
-- (migration 0010) grava o valor ANTERIOR do UPDATE no audit_log — ou
-- seja, o audit_log guarda uma cópia dos dados pessoais que acabaram de
-- ser anonimizados. Isso é necessário para rastrear quem pediu/executou a
-- exclusão (rastreabilidade também é exigência da LGPD), mas significa que
-- a exclusão "definitiva" não é absoluta enquanto o audit_log não tiver
-- uma política de expurgo — não implementada nesta v1.
-- ============================================================================

create or replace function public.anonymize_contact(p_contact_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin_gestor() then
    raise exception 'Apenas admin_gestor pode executar exclusão definitiva de dados (LGPD).';
  end if;

  update public.contacts set
    name = '[excluído a pedido do titular — LGPD]',
    job_title = null,
    phone = null,
    whatsapp = null,
    email = null,
    linkedin_url = null,
    lgpd_opt_in = false,
    deleted_at = coalesce(deleted_at, now())
  where id = p_contact_id;

  if not found then
    raise exception 'Contato não encontrado: %', p_contact_id;
  end if;

  -- p_reason fica só no retorno da chamada/no log da aplicação — o motivo
  -- em si não é dado pessoal do titular, mas também não há um lugar
  -- estruturado para guardá-lo nesta v1 além do que o trigger de auditoria
  -- já registra (quem chamou, quando, o diff do UPDATE).
end;
$$;

create or replace function public.anonymize_lead(p_lead_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin_gestor() then
    raise exception 'Apenas admin_gestor pode executar exclusão definitiva de dados (LGPD).';
  end if;

  update public.leads set
    contact_name = '[excluído a pedido do titular — LGPD]',
    contact_phone = null,
    contact_email = null,
    qualification_answers = '{}'::jsonb,
    deleted_at = coalesce(deleted_at, now())
  where id = p_lead_id;

  if not found then
    raise exception 'Lead não encontrado: %', p_lead_id;
  end if;
end;
$$;

revoke all on function public.anonymize_contact(uuid, text) from public, anon;
grant execute on function public.anonymize_contact(uuid, text) to authenticated;
revoke all on function public.anonymize_lead(uuid, text) from public, anon;
grant execute on function public.anonymize_lead(uuid, text) to authenticated;
