-- ============================================================================
-- 0011: Row Level Security — todas as tabelas
--
-- Modelo (seção 3 do briefing):
--   • Leitura: todo usuário ativo vê tudo (equipe pequena, transparência).
--     settings.restrict_deals_by_owner existe para ligar restrição por dono
--     no futuro, mas o filtro correspondente fica para quando for ativado.
--   • Escrita "comercial" (organizations/contacts/deals/proposals/leads/
--     conversas): admin_gestor e vendedor.
--   • Escrita "técnica/pós-venda" (site_surveys/implantação): admin_gestor
--     e tecnico.
--   • Escrita "operacional" (activities/notes/attachments): qualquer usuário
--     ativo, pois todos os papéis registram atividades.
--   • Configuração (pipelines/products/automations/lead_scoring_rules/
--     goals/settings/profiles.role): somente admin_gestor.
--   • deleted_at é soft delete — RLS não filtra automaticamente; as telas
--     consultam com `.is('deleted_at', null)`.
-- ============================================================================

-- --- profiles -----------------------------------------------------------
alter table public.profiles enable row level security;

create policy profiles_select_all on public.profiles
  for select using (public.is_active_user());

create policy profiles_update_self on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and role = public.current_profile_role());

create policy profiles_update_admin on public.profiles
  for update using (public.is_admin_gestor());

-- --- settings -------------------------------------------------------------
alter table public.settings enable row level security;

create policy settings_select_all on public.settings for select using (public.is_active_user());
create policy settings_update_admin on public.settings for update using (public.is_admin_gestor());

-- --- organizations / contacts / pipelines / deals (comercial) -------------
alter table public.organizations enable row level security;
create policy organizations_select_all on public.organizations for select using (public.is_active_user());
create policy organizations_write_comercial on public.organizations for insert with check (public.is_admin_or_vendedor());
create policy organizations_update_comercial on public.organizations for update using (public.is_admin_or_vendedor());
create policy organizations_delete_admin on public.organizations for delete using (public.is_admin_gestor());

alter table public.contacts enable row level security;
create policy contacts_select_all on public.contacts for select using (public.is_active_user());
create policy contacts_write_comercial on public.contacts for insert with check (public.is_admin_or_vendedor());
create policy contacts_update_comercial on public.contacts for update using (public.is_admin_or_vendedor());
create policy contacts_delete_admin on public.contacts for delete using (public.is_admin_gestor());

alter table public.pipelines enable row level security;
create policy pipelines_select_all on public.pipelines for select using (public.is_active_user());
create policy pipelines_write_admin on public.pipelines for insert with check (public.is_admin_gestor());
create policy pipelines_update_admin on public.pipelines for update using (public.is_admin_gestor());
create policy pipelines_delete_admin on public.pipelines for delete using (public.is_admin_gestor());

alter table public.pipeline_stages enable row level security;
create policy pipeline_stages_select_all on public.pipeline_stages for select using (public.is_active_user());
create policy pipeline_stages_write_admin on public.pipeline_stages for insert with check (public.is_admin_gestor());
create policy pipeline_stages_update_admin on public.pipeline_stages for update using (public.is_admin_gestor());
create policy pipeline_stages_delete_admin on public.pipeline_stages for delete using (public.is_admin_gestor());

alter table public.deals enable row level security;
create policy deals_select_all on public.deals for select using (public.is_active_user());
create policy deals_write_comercial on public.deals for insert with check (public.is_admin_or_vendedor());
create policy deals_update_comercial on public.deals for update using (public.is_admin_or_vendedor());
create policy deals_delete_admin on public.deals for delete using (public.is_admin_gestor());

alter table public.deal_contacts enable row level security;
create policy deal_contacts_select_all on public.deal_contacts for select using (public.is_active_user());
create policy deal_contacts_write_comercial on public.deal_contacts for insert with check (public.is_admin_or_vendedor());
create policy deal_contacts_delete_comercial on public.deal_contacts for delete using (public.is_admin_or_vendedor());

alter table public.deal_products enable row level security;
create policy deal_products_select_all on public.deal_products for select using (public.is_active_user());
create policy deal_products_write_comercial on public.deal_products for insert with check (public.is_admin_or_vendedor());
create policy deal_products_update_comercial on public.deal_products for update using (public.is_admin_or_vendedor());
create policy deal_products_delete_comercial on public.deal_products for delete using (public.is_admin_or_vendedor());

-- --- products (catálogo — configuração) ------------------------------------
alter table public.products enable row level security;
create policy products_select_all on public.products for select using (public.is_active_user());
create policy products_write_admin on public.products for insert with check (public.is_admin_gestor());
create policy products_update_admin on public.products for update using (public.is_admin_gestor());
create policy products_delete_admin on public.products for delete using (public.is_admin_gestor());

-- --- activities / notes / attachments (operacional — qualquer usuário) ----
alter table public.activities enable row level security;
create policy activities_select_all on public.activities for select using (public.is_active_user());
create policy activities_write_all on public.activities for insert with check (public.is_active_user());
create policy activities_update_all on public.activities for update using (public.is_active_user());
create policy activities_delete_own_or_admin on public.activities for delete
  using (public.is_admin_gestor() or owner_id = auth.uid());

alter table public.notes enable row level security;
create policy notes_select_all on public.notes for select using (public.is_active_user());
create policy notes_write_all on public.notes for insert with check (public.is_active_user());
create policy notes_update_own_or_admin on public.notes for update
  using (public.is_admin_gestor() or created_by = auth.uid());
create policy notes_delete_own_or_admin on public.notes for delete
  using (public.is_admin_gestor() or created_by = auth.uid());

alter table public.attachments enable row level security;
create policy attachments_select_all on public.attachments for select using (public.is_active_user());
create policy attachments_write_all on public.attachments for insert with check (public.is_active_user());
create policy attachments_delete_own_or_admin on public.attachments for delete
  using (public.is_admin_gestor() or created_by = auth.uid());

-- --- leads / scoring --------------------------------------------------------
alter table public.lead_scoring_rules enable row level security;
create policy lead_scoring_rules_select_all on public.lead_scoring_rules for select using (public.is_active_user());
create policy lead_scoring_rules_update_admin on public.lead_scoring_rules for update using (public.is_admin_gestor());

alter table public.leads enable row level security;
create policy leads_select_all on public.leads for select using (public.is_active_user());
create policy leads_write_comercial on public.leads for insert with check (public.is_admin_or_vendedor());
create policy leads_update_comercial on public.leads for update using (public.is_admin_or_vendedor());
create policy leads_delete_admin on public.leads for delete using (public.is_admin_gestor());

alter table public.lead_routing_state enable row level security;
create policy lead_routing_state_select_all on public.lead_routing_state for select using (public.is_active_user());
create policy lead_routing_state_write_admin on public.lead_routing_state for all using (public.is_admin_gestor());

-- --- visita técnica (site_surveys) — técnico + admin ------------------------
alter table public.site_surveys enable row level security;
create policy site_surveys_select_all on public.site_surveys for select using (public.is_active_user());
create policy site_surveys_write_tecnico on public.site_surveys for insert
  with check (public.current_profile_role() in ('admin_gestor', 'tecnico', 'vendedor'));
create policy site_surveys_update_tecnico on public.site_surveys for update
  using (public.current_profile_role() in ('admin_gestor', 'tecnico', 'vendedor'));
create policy site_surveys_delete_admin on public.site_surveys for delete using (public.is_admin_gestor());

alter table public.site_survey_photos enable row level security;
create policy site_survey_photos_select_all on public.site_survey_photos for select using (public.is_active_user());
create policy site_survey_photos_write_tecnico on public.site_survey_photos for insert
  with check (public.current_profile_role() in ('admin_gestor', 'tecnico', 'vendedor'));
create policy site_survey_photos_delete_admin on public.site_survey_photos for delete using (public.is_admin_gestor());

-- --- propostas ---------------------------------------------------------------
alter table public.proposals enable row level security;
create policy proposals_select_all on public.proposals for select using (public.is_active_user());
create policy proposals_write_comercial on public.proposals for insert with check (public.is_admin_or_vendedor());
create policy proposals_update_comercial on public.proposals for update using (public.is_admin_or_vendedor());
create policy proposals_delete_admin on public.proposals for delete using (public.is_admin_gestor());

alter table public.proposal_views enable row level security;
create policy proposal_views_select_all on public.proposal_views for select using (public.is_active_user());
-- inserts de visualização pública são feitos via RPC security definer (0012), não direto pelo cliente.

-- --- caixa de entrada ----------------------------------------------------------
alter table public.conversations enable row level security;
create policy conversations_select_all on public.conversations for select using (public.is_active_user());
create policy conversations_write_all on public.conversations for insert with check (public.is_active_user());
create policy conversations_update_all on public.conversations for update using (public.is_active_user());

alter table public.messages enable row level security;
create policy messages_select_all on public.messages for select using (public.is_active_user());
create policy messages_write_all on public.messages for insert with check (public.is_active_user());

alter table public.message_templates enable row level security;
create policy message_templates_select_all on public.message_templates for select using (public.is_active_user());
create policy message_templates_write_admin on public.message_templates for insert with check (public.is_admin_gestor());
create policy message_templates_update_admin on public.message_templates for update using (public.is_admin_gestor());
create policy message_templates_delete_admin on public.message_templates for delete using (public.is_admin_gestor());

-- --- automações e metas (configuração — admin) ---------------------------------
alter table public.automations enable row level security;
create policy automations_select_all on public.automations for select using (public.is_active_user());
create policy automations_write_admin on public.automations for insert with check (public.is_admin_gestor());
create policy automations_update_admin on public.automations for update using (public.is_admin_gestor());
create policy automations_delete_admin on public.automations for delete using (public.is_admin_gestor());

alter table public.automation_runs enable row level security;
create policy automation_runs_select_all on public.automation_runs for select using (public.is_active_user());
-- inserts feitos apenas pelas Edge Functions com service_role (bypassa RLS).

alter table public.goals enable row level security;
create policy goals_select_all on public.goals for select using (public.is_active_user());
create policy goals_write_admin on public.goals for insert with check (public.is_admin_gestor());
create policy goals_update_admin on public.goals for update using (public.is_admin_gestor());
create policy goals_delete_admin on public.goals for delete using (public.is_admin_gestor());

-- --- implantação / pós-venda — técnico + admin ----------------------------------
alter table public.implementation_projects enable row level security;
create policy implementation_projects_select_all on public.implementation_projects for select using (public.is_active_user());
create policy implementation_projects_write_tecnico on public.implementation_projects for insert
  with check (public.current_profile_role() in ('admin_gestor', 'tecnico'));
create policy implementation_projects_update_tecnico on public.implementation_projects for update
  using (public.current_profile_role() in ('admin_gestor', 'tecnico'));
create policy implementation_projects_delete_admin on public.implementation_projects for delete using (public.is_admin_gestor());

alter table public.installation_checklists enable row level security;
create policy installation_checklists_select_all on public.installation_checklists for select using (public.is_active_user());
create policy installation_checklists_write_tecnico on public.installation_checklists for insert
  with check (public.current_profile_role() in ('admin_gestor', 'tecnico'));
create policy installation_checklists_delete_admin on public.installation_checklists for delete using (public.is_admin_gestor());

alter table public.installation_checklist_items enable row level security;
create policy installation_checklist_items_select_all on public.installation_checklist_items for select using (public.is_active_user());
create policy installation_checklist_items_write_tecnico on public.installation_checklist_items for insert
  with check (public.current_profile_role() in ('admin_gestor', 'tecnico'));
create policy installation_checklist_items_update_tecnico on public.installation_checklist_items for update
  using (public.current_profile_role() in ('admin_gestor', 'tecnico'));

alter table public.materials_planned enable row level security;
create policy materials_planned_select_all on public.materials_planned for select using (public.is_active_user());
create policy materials_planned_write_tecnico on public.materials_planned for insert
  with check (public.current_profile_role() in ('admin_gestor', 'tecnico'));
create policy materials_planned_update_tecnico on public.materials_planned for update
  using (public.current_profile_role() in ('admin_gestor', 'tecnico'));

alter table public.materials_consumed enable row level security;
create policy materials_consumed_select_all on public.materials_consumed for select using (public.is_active_user());
create policy materials_consumed_write_tecnico on public.materials_consumed for insert
  with check (public.current_profile_role() in ('admin_gestor', 'tecnico'));

alter table public.occurrences enable row level security;
create policy occurrences_select_all on public.occurrences for select using (public.is_active_user());
create policy occurrences_write_tecnico on public.occurrences for insert
  with check (public.current_profile_role() in ('admin_gestor', 'tecnico'));
create policy occurrences_update_tecnico on public.occurrences for update
  using (public.current_profile_role() in ('admin_gestor', 'tecnico'));

alter table public.acceptance_terms enable row level security;
create policy acceptance_terms_select_all on public.acceptance_terms for select using (public.is_active_user());
-- inserts feitos via RPC security definer (aceite assinado pelo cliente, sem login) — ver 0012.

alter table public.maintenance_contracts enable row level security;
create policy maintenance_contracts_select_all on public.maintenance_contracts for select using (public.is_active_user());
create policy maintenance_contracts_write_admin on public.maintenance_contracts for insert
  with check (public.current_profile_role() in ('admin_gestor', 'tecnico'));
create policy maintenance_contracts_update_admin on public.maintenance_contracts for update
  using (public.current_profile_role() in ('admin_gestor', 'tecnico'));

-- --- audit_log: leitura restrita ao gestor; escrita só via trigger elevado -----
alter table public.audit_log enable row level security;
create policy audit_log_select_admin on public.audit_log for select using (public.is_admin_gestor());
