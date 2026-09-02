-- ============================================================================
-- Seed de dados de exemplo.
--
-- Não semeamos organizações/negócios de demonstração aqui porque eles
-- referenciam owner_id/created_by (profiles), e profiles só existem depois
-- que os 4 usuários reais fizerem login pelo menos uma vez (o trigger
-- handle_new_user cria o profile automaticamente). Ordem recomendada:
--   1. Criar os 4 usuários no Supabase Auth (convite por e-mail).
--   2. Cada um faz login uma vez no app (cria o profile com role=vendedor).
--   3. Um admin ajusta manualmente o campo `role` de cada profile
--      (admin_gestor / vendedor / tecnico) via Supabase Studio.
--   4. Rodar este seed para o catálogo e funil padrão.
--   5. Organizações/negócios de demonstração (hotéis da região, para
--      onboarding) entram como seed adicional na Fase 1, quando as telas
--      de organizações/negócios existirem para validar os dados visualmente.
-- ============================================================================

insert into public.pipelines (name, is_default)
values ('Hotelaria GPON', true)
on conflict do nothing;

do $$
declare
  v_pipeline_id uuid;
begin
  select id into v_pipeline_id from public.pipelines where name = 'Hotelaria GPON';

  insert into public.pipeline_stages (pipeline_id, name, position, color, probability, max_days_in_stage, is_won, is_lost)
  values
    (v_pipeline_id, 'Lead / Prospecção', 1, '#6B7280', 10, 14, false, false),
    (v_pipeline_id, 'Contato feito / Qualificação (SDR)', 2, '#4C8FBD', 20, 10, false, false),
    (v_pipeline_id, 'Visita técnica / Levantamento', 3, '#155787', 40, 20, false, false),
    (v_pipeline_id, 'Proposta enviada', 4, '#17B9C7', 60, 15, false, false),
    (v_pipeline_id, 'Negociação', 5, '#F2A93C', 80, 20, false, false),
    (v_pipeline_id, 'Fechado — Ganho', 6, '#2FB170', 100, null, true, false),
    (v_pipeline_id, 'Fechado — Perdido', 7, '#E5484D', 0, null, false, true)
  on conflict do nothing;
end;
$$;

insert into public.pipelines (name, is_default)
values ('Mídia Indoor / RDS Instoremídia', false), ('Renovação / Recorrência', false)
on conflict do nothing;

insert into public.products (sku, name, category, unit_price, unit_cost, unit)
values
  ('ONT-GPON-01', 'ONT GPON (unidade)', 'GPON', 350.00, 210.00, 'un'),
  ('OLT-GPON-01', 'OLT GPON 16 portas', 'GPON', 18000.00, 12000.00, 'un'),
  ('AP-WIFI6-01', 'Access Point Wi-Fi 6 alta densidade', 'Wi-Fi', 1200.00, 800.00, 'un'),
  ('SWITCH-24P-01', 'Switch gerenciável 24 portas PoE', 'Rede', 2800.00, 1900.00, 'un'),
  ('CAM-IP-01', 'Câmera IP 4MP', 'CFTV', 650.00, 420.00, 'un'),
  ('IPTV-STB-01', 'Set-top box IPTV', 'IPTV', 480.00, 300.00, 'un'),
  ('MO-INSTALACAO', 'Mão de obra — instalação (diária)', 'Serviço', 900.00, null, 'diária'),
  ('MENS-MANUT-01', 'Mensalidade de manutenção/recorrência', 'Recorrência', 0, null, 'mês')
on conflict (sku) do nothing;
