import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { localSoftDelete } from "../offline/offlineStore";
import { queryKeys } from "./queryKeys";

/**
 * Exclusão definitiva de dados pessoais (LGPD, direito de exclusão) —
 * chama a RPC admin-only anonymize_contact (migration 0016), que
 * sobrescreve nome/telefone/e-mail/LinkedIn com placeholders em vez de
 * apagar a linha (contatos são referenciados por atividades, notas,
 * anexos, conversas — apagar quebraria esse histórico). Online-only: é
 * uma ação administrativa rara, não passa pelo motor de sync.
 */
export function useAnonymizeContact(organizationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ contactId, reason }: { contactId: string; reason: string | null }) => {
      const { error } = await supabase.rpc("anonymize_contact", {
        p_contact_id: contactId,
        p_reason: reason,
      });
      if (error) throw error;
      // Reflete no cache local offline (o contato já estava marcado como
      // deletado no servidor pela própria RPC) para a UI parar de mostrá-lo
      // sem esperar o próximo ciclo de sync.
      await localSoftDelete("contacts", contactId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.contacts(organizationId) });
    },
  });
}
