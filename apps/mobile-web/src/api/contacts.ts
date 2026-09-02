import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Contact } from "@crm-antena1/core";
import { localGet, localInsert, localList, localUpdate } from "../offline/offlineStore";
import { runFullSync } from "../offline/syncEngine";
import { useDataVersion } from "../offline/useDataVersion";
import { queryKeys } from "./queryKeys";

export function useContacts(organizationId: string | undefined) {
  const dataVersion = useDataVersion();
  return useQuery({
    queryKey: [...queryKeys.contacts(organizationId ?? ""), dataVersion],
    enabled: !!organizationId,
    queryFn: async () => {
      const rows = await localList("contacts", "organization_id = ? AND deleted_at IS NULL", [
        organizationId as string,
      ]);
      return (rows as unknown as Contact[]).sort((a, b) => a.name.localeCompare(b.name));
    },
  });
}

export function useContact(id: string | undefined) {
  const dataVersion = useDataVersion();
  return useQuery({
    queryKey: [...queryKeys.contact(id ?? ""), dataVersion],
    enabled: !!id,
    queryFn: async () => (await localGet("contacts", id as string)) as unknown as Contact,
  });
}

export type ContactInput = Pick<
  Contact,
  | "organization_id"
  | "name"
  | "job_title"
  | "decision_role"
  | "phone"
  | "whatsapp"
  | "email"
  | "preferred_channel"
  | "lgpd_opt_in"
>;

export function useCreateContact(organizationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<ContactInput>) => {
      const record = await localInsert(
        "contacts",
        {},
        {
          ...input,
          organization_id: organizationId,
          lgpd_opt_in_at: input.lgpd_opt_in ? new Date().toISOString() : null,
        },
      );
      return record as unknown as Contact;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.contacts(organizationId) });
      runFullSync();
    },
  });
}

export function useUpdateContact(id: string, organizationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<ContactInput>) => {
      const record = await localUpdate("contacts", id, input);
      return record as unknown as Contact;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.contacts(organizationId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.contact(id) });
      runFullSync();
    },
  });
}
