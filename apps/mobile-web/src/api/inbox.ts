import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ChannelKind,
  Conversation,
  ConversationStatus,
  Message,
  MessageDirection,
} from "@crm-antena1/core";
import { supabase } from "../lib/supabase";

/**
 * Caixa de entrada unificada — online-only, mesma categoria de proposals/
 * implementation_projects: é trabalho de escritório/triagem, não de campo
 * sem sinal. Ver limitação documentada no README.
 */
export interface ConversationWithLabels extends Conversation {
  contact_name: string | null;
  deal_title: string | null;
}

async function attachLabels(rows: Conversation[]): Promise<ConversationWithLabels[]> {
  const contactIds = [...new Set(rows.map((r) => r.contact_id).filter((v): v is string => !!v))];
  const dealIds = [...new Set(rows.map((r) => r.deal_id).filter((v): v is string => !!v))];

  const [contactsRes, dealsRes] = await Promise.all([
    contactIds.length
      ? supabase.from("contacts").select("id, name").in("id", contactIds)
      : Promise.resolve({ data: [] as { id: string; name: string }[], error: null }),
    dealIds.length
      ? supabase.from("deals").select("id, title").in("id", dealIds)
      : Promise.resolve({ data: [] as { id: string; title: string }[], error: null }),
  ]);
  if (contactsRes.error) throw contactsRes.error;
  if (dealsRes.error) throw dealsRes.error;

  const contactById = new Map((contactsRes.data ?? []).map((c) => [c.id, c.name]));
  const dealById = new Map((dealsRes.data ?? []).map((d) => [d.id, d.title]));

  return rows.map((row) => ({
    ...row,
    contact_name: row.contact_id ? (contactById.get(row.contact_id) ?? null) : null,
    deal_title: row.deal_id ? (dealById.get(row.deal_id) ?? null) : null,
  }));
}

export interface ConversationFilters {
  channel?: ChannelKind | null;
  status?: ConversationStatus | null;
  assignedTo?: string | null;
}

export function useConversations(filters: ConversationFilters) {
  return useQuery({
    queryKey: ["conversations", filters],
    queryFn: async () => {
      let query = supabase.from("conversations").select("*").is("deleted_at", null);
      if (filters.channel) query = query.eq("channel", filters.channel);
      if (filters.status) query = query.eq("status", filters.status);
      if (filters.assignedTo) query = query.eq("assigned_to", filters.assignedTo);
      query = query.order("last_message_at", { ascending: false, nullsFirst: false });

      const { data, error } = await query;
      if (error) throw error;
      return attachLabels((data ?? []) as Conversation[]);
    },
  });
}

export function useConversation(id: string | undefined) {
  return useQuery({
    queryKey: ["conversations", "detail", id ?? ""],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("conversations").select("*").eq("id", id).single();
      if (error) throw error;
      const [withLabels] = await attachLabels([data as Conversation]);
      return withLabels;
    },
  });
}

export function useConversationMessages(conversationId: string | undefined) {
  return useQuery({
    queryKey: ["messages", conversationId ?? ""],
    enabled: !!conversationId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("sent_at", { ascending: true });
      if (error) throw error;
      return data as Message[];
    },
  });
}

/**
 * Acha a conversa aberta mais recente do canal com o contato/negócio, ou
 * cria uma nova. Função "crua" (não é hook) porque é chamada de fora de um
 * componente de lista — hoje só pelo useWhatsAppAction, ao abrir o wa.me,
 * para a mensagem aparecer na caixa de entrada unificada sem duplicar
 * conversas a cada envio.
 */
export async function findOrCreateConversation(params: {
  channel: ChannelKind;
  contactId: string | null;
  dealId: string | null;
  createdBy: string | null;
}): Promise<Conversation> {
  if (!params.contactId && !params.dealId) {
    throw new Error("findOrCreateConversation requer contactId ou dealId");
  }

  let query = supabase
    .from("conversations")
    .select("*")
    .eq("channel", params.channel)
    .is("deleted_at", null);
  query = params.contactId
    ? query.eq("contact_id", params.contactId)
    : query.eq("deal_id", params.dealId as string);

  const { data: existing, error } = await query
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (existing) return existing as Conversation;

  const { data: created, error: createError } = await supabase
    .from("conversations")
    .insert({
      channel: params.channel,
      contact_id: params.contactId,
      deal_id: params.dealId,
      status: "respondido",
      created_by: params.createdBy,
    })
    .select("*")
    .single();
  if (createError) throw createError;
  return created as Conversation;
}

/** Contraparte "crua" de useLogMessage, para uso fora de componentes. */
export async function logConversationMessage(params: {
  conversationId: string;
  direction: MessageDirection;
  body: string;
  createdBy: string | null;
}): Promise<void> {
  const now = new Date().toISOString();
  const { error: msgError } = await supabase.from("messages").insert({
    conversation_id: params.conversationId,
    direction: params.direction,
    body: params.body,
    status: "sent",
    sent_at: now,
    created_by: params.createdBy,
  });
  if (msgError) throw msgError;

  const { error: convError } = await supabase
    .from("conversations")
    .update({
      status: params.direction === "inbound" ? "novo" : "respondido",
      last_message_at: now,
    })
    .eq("id", params.conversationId);
  if (convError) throw convError;
}

export function useCreateConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      channel: ChannelKind;
      contactId: string | null;
      dealId: string | null;
      direction: MessageDirection;
      body: string;
      createdBy: string | null;
    }) => {
      const now = new Date().toISOString();
      const { data: conversation, error: convError } = await supabase
        .from("conversations")
        .insert({
          channel: input.channel,
          contact_id: input.contactId,
          deal_id: input.dealId,
          status: input.direction === "inbound" ? "novo" : "respondido",
          last_message_at: now,
          created_by: input.createdBy,
        })
        .select("*")
        .single();
      if (convError) throw convError;

      const { error: msgError } = await supabase.from("messages").insert({
        conversation_id: conversation.id,
        direction: input.direction,
        body: input.body,
        status: "sent",
        sent_at: now,
        created_by: input.createdBy,
      });
      if (msgError) throw msgError;

      return conversation as Conversation;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["conversations"] }),
  });
}

export function useLogMessage(conversationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { direction: MessageDirection; body: string; createdBy: string | null }) =>
      logConversationMessage({ conversationId, ...input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["messages", conversationId] });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

export function useUpdateConversationStatus(conversationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (status: ConversationStatus) => {
      const { error } = await supabase
        .from("conversations")
        .update({ status })
        .eq("id", conversationId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["conversations"] }),
  });
}

export function useAssignConversationToMe(conversationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from("conversations")
        .update({ assigned_to: userId })
        .eq("id", conversationId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["conversations"] }),
  });
}

export function useLinkConversationEntity(conversationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { contactId: string | null; dealId: string | null }) => {
      const { error } = await supabase
        .from("conversations")
        .update({ contact_id: input.contactId, deal_id: input.dealId })
        .eq("id", conversationId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["conversations"] }),
  });
}
