import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import type { AcceptanceTerm } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";

export function useAcceptanceTerms(projectId: string | undefined) {
  return useQuery({
    queryKey: ["acceptance_terms", projectId ?? ""],
    enabled: !!projectId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("acceptance_terms")
        .select("*")
        .eq("implementation_project_id", projectId)
        .order("accepted_at", { ascending: false });
      if (error) throw error;
      return data as AcceptanceTerm[];
    },
  });
}

async function fetchClientIp(): Promise<string> {
  try {
    const response = await fetch("https://api.ipify.org?format=json");
    const json = (await response.json()) as { ip: string };
    return json.ip;
  } catch {
    return "não disponível";
  }
}

/**
 * Aceite simples (v1, sem provedor pago — decisão do briefing): nome +
 * documento + IP + timestamp + hash do resumo aceito, via a RPC
 * sign_acceptance_term (SECURITY DEFINER, migration 0012). Usa o
 * public_token do projeto mesmo estando autenticado no app — é a mesma
 * função que o portal público (sem login) usaria.
 */
export function useSignAcceptanceTerm(projectId: string, publicToken: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { signerName: string; signerDocument: string | null; documentSummary: string }) => {
      const documentHash = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        params.documentSummary,
      );
      const ip = await fetchClientIp();

      const { data, error } = await supabase.rpc("sign_acceptance_term", {
        p_token: publicToken,
        p_signer_name: params.signerName,
        p_signer_document: params.signerDocument,
        p_document_hash: documentHash,
        p_ip: ip,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["acceptance_terms", projectId] }),
  });
}
