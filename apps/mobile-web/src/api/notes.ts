import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Note } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";
import { queryKeys } from "./queryKeys";

interface NoteFilter {
  dealId?: string;
  organizationId?: string;
}

export function useNotes(filter: NoteFilter) {
  return useQuery({
    queryKey: queryKeys.notes(filter),
    enabled: !!(filter.dealId || filter.organizationId),
    queryFn: async () => {
      let query = supabase
        .from("notes")
        .select("*")
        .is("deleted_at", null)
        .order("created_at", { ascending: false });

      if (filter.dealId) query = query.eq("deal_id", filter.dealId);
      if (filter.organizationId) query = query.eq("organization_id", filter.organizationId);

      const { data, error } = await query;
      if (error) throw error;
      return data as Note[];
    },
  });
}

export function useCreateNote(filter: NoteFilter) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) => {
      const { data, error } = await supabase
        .from("notes")
        .insert({
          body,
          deal_id: filter.dealId ?? null,
          organization_id: filter.organizationId ?? null,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data as Note;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notes(filter) });
    },
  });
}
