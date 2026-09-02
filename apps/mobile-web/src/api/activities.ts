import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Activity, ActivityType } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";
import { queryKeys } from "./queryKeys";

interface ActivityFilter {
  dealId?: string;
  organizationId?: string;
  ownerId?: string;
  onlyPending?: boolean;
}

export function useActivities(filter: ActivityFilter) {
  const key = queryKeys.activities({
    dealId: filter.dealId,
    organizationId: filter.organizationId,
    ownerId: filter.ownerId,
  });
  return useQuery({
    queryKey: [...key, filter.onlyPending ?? false],
    enabled: !!(filter.dealId || filter.organizationId || filter.ownerId),
    queryFn: async () => {
      let query = supabase
        .from("activities")
        .select("*")
        .is("deleted_at", null)
        .order("due_at", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false });

      if (filter.dealId) query = query.eq("deal_id", filter.dealId);
      if (filter.organizationId) query = query.eq("organization_id", filter.organizationId);
      if (filter.ownerId) query = query.eq("owner_id", filter.ownerId);
      if (filter.onlyPending) query = query.is("completed_at", null);

      const { data, error } = await query;
      if (error) throw error;
      return data as Activity[];
    },
  });
}

export interface MyActivity extends Activity {
  deal: { id: string; title: string } | null;
  organization: { id: string; name: string } | null;
}

/** "Minhas tarefas" — atividades do usuário logado, com o negócio/organização já resolvidos. */
export function useMyActivities(ownerId: string | undefined, onlyPending: boolean) {
  return useQuery({
    queryKey: ["activities", "mine", ownerId, onlyPending],
    enabled: !!ownerId,
    queryFn: async () => {
      let query = supabase
        .from("activities")
        .select("*, deal:deals(id, title), organization:organizations(id, name)")
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .order("due_at", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false });

      if (onlyPending) query = query.is("completed_at", null);

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as MyActivity[];
    },
  });
}

export interface ActivityInput {
  type: ActivityType;
  deal_id?: string | null;
  organization_id?: string | null;
  contact_id?: string | null;
  owner_id: string;
  due_at?: string | null;
  notes?: string | null;
  outcome?: string | null;
}

export function useCreateActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: ActivityInput) => {
      const { data, error } = await supabase.from("activities").insert(input).select("*").single();
      if (error) throw error;
      return data as Activity;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities"] });
    },
  });
}

export function useCompleteActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, outcome }: { id: string; outcome?: string }) => {
      const { data, error } = await supabase
        .from("activities")
        .update({ completed_at: new Date().toISOString(), outcome: outcome ?? null })
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data as Activity;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities"] });
    },
  });
}
