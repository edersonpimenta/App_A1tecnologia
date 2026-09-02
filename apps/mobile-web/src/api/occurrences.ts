import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Occurrence } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";

export function useOccurrences(projectId: string | undefined) {
  return useQuery({
    queryKey: ["occurrences", projectId ?? ""],
    enabled: !!projectId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("occurrences")
        .select("*")
        .eq("implementation_project_id", projectId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Occurrence[];
    },
  });
}

export function useCreateOccurrence(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      description,
      dueDate,
      createdBy,
    }: {
      description: string;
      dueDate: string | null;
      createdBy: string | null;
    }) => {
      const { error } = await supabase.from("occurrences").insert({
        implementation_project_id: projectId,
        description,
        due_date: dueDate,
        responsible_id: createdBy,
        created_by: createdBy,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["occurrences", projectId] }),
  });
}

export function useResolveOccurrence(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("occurrences").update({ resolved_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["occurrences", projectId] }),
  });
}
