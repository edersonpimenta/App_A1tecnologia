import { useQuery } from "@tanstack/react-query";
import type { Contact, Deal, Organization } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";
import { queryKeys } from "./queryKeys";

export interface GlobalSearchResult {
  organizations: Organization[];
  contacts: (Contact & { organization: { name: string } | null })[];
  deals: (Deal & { organization: { name: string } | null })[];
}

/** Busca global simples por nome/título, usada na Fase 1 (seção 5.1 do briefing). */
export function useGlobalSearch(term: string) {
  const trimmed = term.trim();
  return useQuery({
    queryKey: queryKeys.search(trimmed),
    enabled: trimmed.length >= 2,
    queryFn: async (): Promise<GlobalSearchResult> => {
      const [orgs, contacts, deals] = await Promise.all([
        supabase
          .from("organizations")
          .select("*")
          .is("deleted_at", null)
          .ilike("name", `%${trimmed}%`)
          .limit(10),
        supabase
          .from("contacts")
          .select("*, organization:organizations(name)")
          .is("deleted_at", null)
          .ilike("name", `%${trimmed}%`)
          .limit(10),
        supabase
          .from("deals")
          .select("*, organization:organizations(name)")
          .is("deleted_at", null)
          .ilike("title", `%${trimmed}%`)
          .limit(10),
      ]);

      if (orgs.error) throw orgs.error;
      if (contacts.error) throw contacts.error;
      if (deals.error) throw deals.error;

      return {
        organizations: orgs.data as Organization[],
        contacts: contacts.data as unknown as GlobalSearchResult["contacts"],
        deals: deals.data as unknown as GlobalSearchResult["deals"],
      };
    },
  });
}
