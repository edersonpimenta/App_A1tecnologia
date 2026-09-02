-- ============================================================================
-- 0010: log de auditoria (quem alterou o quê e quando) — requisito LGPD/seção 3
-- ============================================================================

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  table_name text not null,
  record_id uuid not null,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  changed_by uuid references public.profiles (id),
  changed_at timestamptz not null default now(),
  diff jsonb not null default '{}'::jsonb
);

create index audit_log_table_record_idx on public.audit_log (table_name, record_id);
create index audit_log_changed_at_idx on public.audit_log (changed_at);

create function public.record_audit_log()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_diff jsonb;
  v_record_id uuid;
begin
  if tg_op = 'DELETE' then
    v_diff = to_jsonb(old);
    v_record_id = old.id;
  elsif tg_op = 'UPDATE' then
    v_diff = jsonb_build_object('old', to_jsonb(old), 'new', to_jsonb(new));
    v_record_id = new.id;
  else
    v_diff = to_jsonb(new);
    v_record_id = new.id;
  end if;

  insert into public.audit_log (table_name, record_id, action, changed_by, diff)
  values (tg_table_name, v_record_id, tg_op, auth.uid(), v_diff);

  return coalesce(new, old);
end;
$$;

-- Auditoria nas entidades de negócio mais sensíveis (dados pessoais e valores
-- comerciais — suficiente para o requisito de auditoria da v1 sem instrumentar
-- toda tabela de configuração).
do $$
declare
  t text;
begin
  foreach t in array array[
    'organizations', 'contacts', 'deals', 'proposals',
    'leads', 'implementation_projects', 'maintenance_contracts'
  ]
  loop
    execute format(
      'create trigger %I_audit_trigger after insert or update or delete on public.%I
       for each row execute procedure public.record_audit_log();',
      t, t
    );
  end loop;
end;
$$;
