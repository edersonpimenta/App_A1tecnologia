import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import type { Attachment } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";
import { queryKeys } from "./queryKeys";

interface AttachmentFilter {
  dealId?: string;
  organizationId?: string;
}

const BUCKET = "attachments";

export function useAttachments(filter: AttachmentFilter) {
  return useQuery({
    queryKey: queryKeys.attachments(filter),
    enabled: !!(filter.dealId || filter.organizationId),
    queryFn: async () => {
      let query = supabase
        .from("attachments")
        .select("*")
        .is("deleted_at", null)
        .order("created_at", { ascending: false });

      if (filter.dealId) query = query.eq("deal_id", filter.dealId);
      if (filter.organizationId) query = query.eq("organization_id", filter.organizationId);

      const { data, error } = await query;
      if (error) throw error;
      return data as Attachment[];
    },
  });
}

/** Bucket "attachments" é privado — o file_url salvo é o caminho no Storage, não uma URL pública. */
export async function getSignedAttachmentUrl(path: string, expiresInSeconds = 60) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, expiresInSeconds);
  if (error) throw error;
  return data.signedUrl;
}

export function useUploadAttachment(filter: AttachmentFilter) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const picked = await DocumentPicker.getDocumentAsync({ multiple: false, copyToCacheDirectory: true });
      if (picked.canceled || !picked.assets?.[0]) return null;

      const file = picked.assets[0];
      const folder = filter.dealId ? `deals/${filter.dealId}` : `organizations/${filter.organizationId}`;
      const safeName = file.name.replace(/[^\w.\-]/g, "_");
      const path = `${folder}/${Date.now()}-${safeName}`;

      const response = await fetch(file.uri);
      const blob = await response.blob();

      const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, blob, {
        contentType: file.mimeType ?? "application/octet-stream",
        upsert: false,
      });
      if (uploadError) throw uploadError;

      const { data, error } = await supabase
        .from("attachments")
        .insert({
          file_name: file.name,
          file_url: path,
          mime_type: file.mimeType ?? null,
          size_bytes: file.size ?? null,
          deal_id: filter.dealId ?? null,
          organization_id: filter.organizationId ?? null,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data as Attachment;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.attachments(filter) });
    },
  });
}
