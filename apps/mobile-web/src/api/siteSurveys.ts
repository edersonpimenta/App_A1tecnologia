import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SiteSurveyAnswers } from "@crm-antena1/core";
import { localGet, localInsert, localList, localUpdate } from "../offline/offlineStore";
import { runFullSync } from "../offline/syncEngine";
import { useDataVersion } from "../offline/useDataVersion";

export interface SiteSurvey {
  id: string;
  deal_id: string;
  organization_id: string;
  sections: SiteSurveyAnswers;
  responsible_id: string | null;
  signature_url: string | null;
  signed_at: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  deleted_at: string | null;
}

export function useSiteSurveysByDeal(dealId: string | undefined) {
  const dataVersion = useDataVersion();
  return useQuery({
    queryKey: ["site_surveys", "by-deal", dealId ?? "", dataVersion],
    enabled: !!dealId,
    queryFn: async () => {
      const rows = await localList("site_surveys", "deal_id = ? AND deleted_at IS NULL", [
        dealId as string,
      ]);
      return (rows as unknown as SiteSurvey[]).sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
  });
}

export function useSiteSurvey(id: string | undefined) {
  const dataVersion = useDataVersion();
  return useQuery({
    queryKey: ["site_surveys", "detail", id ?? "", dataVersion],
    enabled: !!id,
    queryFn: async () => (await localGet("site_surveys", id as string)) as unknown as SiteSurvey,
  });
}

export function useCreateSiteSurvey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { deal_id: string; organization_id: string; responsible_id: string }) => {
      const record = await localInsert(
        "site_surveys",
        { created_by: input.responsible_id },
        { ...input, sections: {} },
      );
      return record as unknown as SiteSurvey;
    },
    onSuccess: (survey) => {
      queryClient.invalidateQueries({ queryKey: ["site_surveys", "by-deal", survey.deal_id] });
      runFullSync();
    },
  });
}

/** Autosave: mescla as respostas de UMA seção nas já salvas — não afeta as demais. */
export function useSaveSiteSurveySection(surveyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      sectionKey,
      answers,
    }: {
      sectionKey: string;
      answers: Record<string, unknown>;
    }) => {
      const current = (await localGet("site_surveys", surveyId)) as unknown as SiteSurvey | null;
      if (!current) throw new Error("Visita técnica não encontrada localmente.");
      const sections = { ...current.sections, [sectionKey]: answers };
      const record = await localUpdate("site_surveys", surveyId, { sections });
      return record as unknown as SiteSurvey;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["site_surveys", "detail", surveyId] });
      // Autosave silencioso: não dispara sync a cada tecla — a sincronização
      // acontece nos gatilhos normais (conectividade, foreground, botão).
    },
  });
}

export function useSignSiteSurvey(surveyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (signatureUrl: string) => {
      const record = await localUpdate("site_surveys", surveyId, {
        signature_url: signatureUrl,
        signed_at: new Date().toISOString(),
      });
      return record as unknown as SiteSurvey;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["site_surveys", "detail", surveyId] });
      runFullSync();
    },
  });
}
