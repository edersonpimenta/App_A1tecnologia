import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Contact } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";
import { queryKeys } from "./queryKeys";

export function useContacts(organizationId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.contacts(organizationId ?? ""),
    enabled: !!organizationId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contacts")
        .select("*")
        .eq("organization_id", organizationId)
        .is("deleted_at", null)
        .order("name", { ascending: true });
      if (error) throw error;
      return data as Contact[];
    },
  });
}

export function useContact(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.contact(id ?? ""),
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("contacts").select("*").eq("id", id).single();
      if (error) throw error;
      return data as Contact;
    },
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
      const { data, error } = await supabase
        .from("contacts")
        .insert({
          ...input,
          organization_id: organizationId,
          lgpd_opt_in_at: input.lgpd_opt_in ? new Date().toISOString() : null,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data as Contact;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.contacts(organizationId) });
    },
  });
}

export function useUpdateContact(id: string, organizationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<ContactInput>) => {
      const { data, error } = await supabase
        .from("contacts")
        .update(input)
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data as Contact;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.contacts(organizationId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.contact(id) });
    },
  });
}
