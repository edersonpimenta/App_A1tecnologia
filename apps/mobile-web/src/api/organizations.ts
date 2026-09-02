import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Organization } from "@crm-antena1/core";
import { localGet, localInsert, localList, localUpdate } from "../offline/offlineStore";
import { runFullSync } from "../offline/syncEngine";
import { useDataVersion } from "../offline/useDataVersion";
import { useSession } from "../lib/SessionProvider";
import { queryKeys } from "./queryKeys";

/**
 * Local-first: lê e escreve direto no SQLite (instantâneo, funciona offline)
 * e dispara sincronização em segundo plano. As telas continuam usando os
 * mesmos hooks da Fase 1 — só a implementação por trás mudou.
 */
export function useOrganizations(search: string) {
  const dataVersion = useDataVersion();
  return useQuery({
    queryKey: [...queryKeys.organizations(search), dataVersion],
    queryFn: async () => {
      const term = search.trim();
      const rows = term
        ? await localList("organizations", "deleted_at IS NULL AND name LIKE ?", [`%${term}%`])
        : await localList("organizations", "deleted_at IS NULL");
      return (rows as unknown as Organization[]).sort((a, b) => a.name.localeCompare(b.name));
    },
  });
}

export function useOrganization(id: string | undefined) {
  const dataVersion = useDataVersion();
  return useQuery({
    queryKey: [...queryKeys.organization(id ?? ""), dataVersion],
    enabled: !!id,
    queryFn: async () => (await localGet("organizations", id as string)) as unknown as Organization,
  });
}

export type OrganizationInput = Pick<
  Organization,
  "name" | "cnpj" | "type" | "units_count" | "stores_count" | "city" | "state" | "address" | "website" | "segment" | "brand_network"
>;

export function useCreateOrganization() {
  const queryClient = useQueryClient();
  const { profile } = useSession();
  return useMutation({
    mutationFn: async (input: Partial<OrganizationInput>) => {
      const record = await localInsert("organizations", { created_by: profile?.id ?? null }, input);
      return record as unknown as Organization;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      runFullSync();
    },
  });
}

export function useUpdateOrganization(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<OrganizationInput>) => {
      const record = await localUpdate("organizations", id, input);
      return record as unknown as Organization;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.organization(id) });
      runFullSync();
    },
  });
}
