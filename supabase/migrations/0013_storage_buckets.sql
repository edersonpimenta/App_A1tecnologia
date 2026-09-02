-- ============================================================================
-- 0013: buckets de Storage e políticas de acesso
--
--   • attachments, site-survey-photos: privados — só a equipe autenticada
--     lê/escreve (fotos de visita, anexos de proposta/negócio).
--   • proposals: público — o PDF da proposta é acessado pelo cliente via link
--     rastreável (caminho com UUID não enumerável). Revisitar com URLs
--     assinadas na Fase 4 se for necessário um controle mais estrito.
--   • avatars: público — foto de perfil dos 4 usuários.
-- ============================================================================

insert into storage.buckets (id, name, public)
values
  ('attachments', 'attachments', false),
  ('site-survey-photos', 'site-survey-photos', false),
  ('proposals', 'proposals', true),
  ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- --- buckets privados: leitura/escrita restrita à equipe autenticada -------
create policy attachments_bucket_select on storage.objects
  for select using (bucket_id = 'attachments' and public.is_active_user());
create policy attachments_bucket_insert on storage.objects
  for insert with check (bucket_id = 'attachments' and public.is_active_user());
create policy attachments_bucket_delete on storage.objects
  for delete using (bucket_id = 'attachments' and public.is_active_user());

create policy site_survey_photos_bucket_select on storage.objects
  for select using (bucket_id = 'site-survey-photos' and public.is_active_user());
create policy site_survey_photos_bucket_insert on storage.objects
  for insert with check (bucket_id = 'site-survey-photos' and public.is_active_user());
create policy site_survey_photos_bucket_delete on storage.objects
  for delete using (bucket_id = 'site-survey-photos' and public.is_active_user());

-- --- buckets públicos: leitura livre (endpoint público), escrita só equipe --
create policy proposals_bucket_insert on storage.objects
  for insert with check (bucket_id = 'proposals' and public.is_active_user());
create policy proposals_bucket_delete on storage.objects
  for delete using (bucket_id = 'proposals' and public.is_active_user());

create policy avatars_bucket_insert on storage.objects
  for insert with check (bucket_id = 'avatars' and public.is_active_user());
create policy avatars_bucket_update_own on storage.objects
  for update using (bucket_id = 'avatars' and owner = auth.uid());
