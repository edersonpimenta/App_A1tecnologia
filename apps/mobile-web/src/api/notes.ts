import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Note } from "@crm-antena1/core";
import { localInsert, localList } from "../offline/offlineStore";
import { runFullSync } from "../offline/syncEngine";
import { useDataVersion } from "../offline/useDataVersion";
import { useSession } from "../lib/SessionProvider";
import { queryKeys } from "./queryKeys";

interface NoteFilter {
  dealId?: string;
  organizationId?: string;
}

export function useNotes(filter: NoteFilter) {
  const dataVersion = useDataVersion();
  return useQuery({
    queryKey: [...queryKeys.notes(filter), dataVersion],
    enabled: !!(filter.dealId || filter.organizationId),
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
      const rows = (await localList("notes", clauses.join(" AND "), params)) as unknown as Note[];
      return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
  });
}

export function useCreateNote(filter: NoteFilter) {
  const queryClient = useQueryClient();
  const { profile } = useSession();
  return useMutation({
    mutationFn: async (body: string) => {
      const record = await localInsert(
        "notes",
        { created_by: profile?.id ?? null },
        {
          body,
          deal_id: filter.dealId ?? null,
          organization_id: filter.organizationId ?? null,
        },
      );
      return record as unknown as Note;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notes(filter) });
      runFullSync();
    },
  });
}
