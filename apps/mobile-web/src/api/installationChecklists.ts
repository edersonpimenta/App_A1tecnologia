import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import {
  INSTALLATION_CHECKLIST_TEMPLATES,
  type InstallationChecklist,
  type InstallationChecklistItem,
  type InstallationServiceType,
} from "@crm-antena1/core";
import { supabase } from "../lib/supabase";

const BUCKET = "attachments";

export function useInstallationChecklists(projectId: string | undefined) {
  return useQuery({
    queryKey: ["installation_checklists", projectId ?? ""],
    enabled: !!projectId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("installation_checklists")
        .select("*")
        .eq("implementation_project_id", projectId)
        .order("created_at");
      if (error) throw error;
      return data as InstallationChecklist[];
    },
  });
}

export function useChecklistItems(checklistId: string | undefined) {
  return useQuery({
    queryKey: ["installation_checklist_items", checklistId ?? ""],
    enabled: !!checklistId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("installation_checklist_items")
        .select("*")
        .eq("checklist_id", checklistId)
        .order("position");
      if (error) throw error;
      return data as InstallationChecklistItem[];
    },
  });
}

/** Cria a checklist e já popula os itens a partir do template padrão do
 * tipo de serviço (packages/core) — o técnico pode editar/remover depois. */
export function useCreateChecklist(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (serviceType: InstallationServiceType) => {
      const { data: checklist, error } = await supabase
        .from("installation_checklists")
        .insert({ implementation_project_id: projectId, service_type: serviceType })
        .select("*")
        .single();
      if (error) throw error;

      const items = INSTALLATION_CHECKLIST_TEMPLATES[serviceType].map((label, position) => ({
        checklist_id: checklist.id,
        label,
        position,
      }));
      const { error: itemsError } = await supabase.from("installation_checklist_items").insert(items);
      if (itemsError) throw itemsError;

      return checklist as InstallationChecklist;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["installation_checklists", projectId] }),
  });
}

export function useToggleChecklistItem(checklistId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, done, doneBy }: { id: string; done: boolean; doneBy: string | null }) => {
      const { error } = await supabase
        .from("installation_checklist_items")
        .update({ done, done_at: done ? new Date().toISOString() : null, done_by: done ? doneBy : null })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["installation_checklist_items", checklistId] }),
  });
}

/** Evidência fotográfica por item (seção 5.8 do briefing). Tira a foto,
 * sobe pro bucket "attachments" e já marca o item como concluído. */
export function useCapturePhotoForChecklistItem(checklistId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ itemId, doneBy }: { itemId: string; doneBy: string | null }) => {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) throw new Error("Permissão de câmera negada.");

      const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
      if (result.canceled || !result.assets?.[0]) return null;

      const path = `installation-checklists/${itemId}-${Date.now()}.jpg`;
      const response = await fetch(result.assets[0].uri);
      const blob = await response.blob();
      const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, blob, {
        contentType: "image/jpeg",
      });
      if (uploadError) throw uploadError;

      const { error } = await supabase
        .from("installation_checklist_items")
        .update({ photo_url: path, done: true, done_at: new Date().toISOString(), done_by: doneBy })
        .eq("id", itemId);
      if (error) throw error;

      return path;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["installation_checklist_items", checklistId] }),
  });
}

export async function getSignedChecklistPhotoUrl(path: string) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60);
  if (error) throw error;
  return data.signedUrl;
}
