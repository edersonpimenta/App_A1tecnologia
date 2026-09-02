import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Activity, ActivityType, Deal, Organization } from "@crm-antena1/core";
import { localGet, localInsert, localList, localUpdate } from "../offline/offlineStore";
import { runFullSync } from "../offline/syncEngine";
import { useDataVersion } from "../offline/useDataVersion";
import { queryKeys } from "./queryKeys";

interface ActivityFilter {
  dealId?: string;
  organizationId?: string;
  ownerId?: string;
  onlyPending?: boolean;
}

export function useActivities(filter: ActivityFilter) {
  const dataVersion = useDataVersion();
  const key = queryKeys.activities({
    dealId: filter.dealId,
    organizationId: filter.organizationId,
    ownerId: filter.ownerId,
  });
  return useQuery({
    queryKey: [...key, filter.onlyPending ?? false, dataVersion],
    enabled: !!(filter.dealId || filter.organizationId || filter.ownerId),
    queryFn: async () => {
      const clauses: string[] = ["deleted_at IS NULL"];
      const params: string[] = [];
      if (filter.dealId) {
        clauses.push("deal_id = ?");
        params.push(filter.dealId);
      }
      if (filter.organizationId) {
        clauses.push("organization_id = ?");
        params.push(filter.organizationId);
      }
      if (filter.ownerId) {
        clauses.push("owner_id = ?");
        params.push(filter.ownerId);
      }
      if (filter.onlyPending) clauses.push("completed_at IS NULL");

      const rows = (await localList("activities", clauses.join(" AND "), params)) as unknown as Activity[];
      return rows.sort((a, b) => {
        const aDue = a.due_at ?? a.created_at;
        const bDue = b.due_at ?? b.created_at;
        return bDue.localeCompare(aDue);
      });
    },
  });
}

export interface MyActivity extends Activity {
  deal: { id: string; title: string } | null;
  organization: { id: string; name: string } | null;
}

/** "Minhas tarefas" — atividades do usuário logado, com negócio/organização resolvidos do cache local. */
export function useMyActivities(ownerId: string | undefined, onlyPending: boolean) {
  const dataVersion = useDataVersion();
  return useQuery({
    queryKey: ["activities", "mine", ownerId, onlyPending, dataVersion],
    enabled: !!ownerId,
    queryFn: async () => {
      const clauses = ["deleted_at IS NULL", "owner_id = ?"];
      const params = [ownerId as string];
      if (onlyPending) clauses.push("completed_at IS NULL");

      const rows = (await localList("activities", clauses.join(" AND "), params)) as unknown as Activity[];
      const sorted = rows.sort((a, b) => {
        const aDue = a.due_at ?? a.created_at;
        const bDue = b.due_at ?? b.created_at;
        return bDue.localeCompare(aDue);
      });

      const result: MyActivity[] = [];
      for (const activity of sorted) {
        const deal = activity.deal_id ? ((await localGet("deals", activity.deal_id)) as unknown as Deal | null) : null;
        const organization = activity.organization_id
          ? ((await localGet("organizations", activity.organization_id)) as unknown as Organization | null)
          : null;
        result.push({
          ...activity,
          deal: deal ? { id: deal.id, title: deal.title } : null,
          organization: organization ? { id: organization.id, name: organization.name } : null,
        });
      }
      return result;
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
      const record = await localInsert("activities", { created_by: input.owner_id }, { ...input });
      return record as unknown as Activity;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities"] });
      runFullSync();
    },
  });
}

export function useCompleteActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, outcome }: { id: string; outcome?: string }) => {
      const record = await localUpdate("activities", id, {
        completed_at: new Date().toISOString(),
        outcome: outcome ?? null,
      });
      return record as unknown as Activity;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities"] });
      runFullSync();
    },
  });
}
