import { useQuery } from "@tanstack/react-query";
import type { Contact, Deal, Organization } from "@crm-antena1/core";
import { localGet, localList } from "../offline/offlineStore";
import { useDataVersion } from "../offline/useDataVersion";
import { queryKeys } from "./queryKeys";

export interface GlobalSearchResult {
  organizations: Organization[];
  contacts: (Contact & { organization: { name: string } | null })[];
  deals: (Deal & { organization: { name: string } | null })[];
}

/** Busca global no cache local (funciona offline) — seção 5.1 do briefing. */
export function useGlobalSearch(term: string) {
  const trimmed = term.trim();
  const dataVersion = useDataVersion();
  return useQuery({
    queryKey: [...queryKeys.search(trimmed), dataVersion],
    enabled: trimmed.length >= 2,
    queryFn: async (): Promise<GlobalSearchResult> => {
      const like = `%${trimmed}%`;

      const orgs = (await localList("organizations", "deleted_at IS NULL AND name LIKE ?", [
        like,
      ])) as unknown as Organization[];

      const contactRows = (await localList("contacts", "deleted_at IS NULL AND name LIKE ?", [
        like,
      ])) as unknown as Contact[];
      const contacts = await Promise.all(
        contactRows.slice(0, 10).map(async (c) => ({
          ...c,
          organization: (await localGet("organizations", c.organization_id)) as unknown as
            | { name: string }
            | null,
        })),
      );

      const dealRows = (await localList("deals", "deleted_at IS NULL AND title LIKE ?", [
        like,
      ])) as unknown as Deal[];
      const deals = await Promise.all(
        dealRows.slice(0, 10).map(async (d) => ({
          ...d,
          organization: (await localGet("organizations", d.organization_id)) as unknown as
            | { name: string }
            | null,
        })),
      );

      return { organizations: orgs.slice(0, 10), contacts, deals };
    },
  });
}
