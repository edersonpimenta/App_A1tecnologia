import type { ConversationStatus } from "../types/entities";

export type SlaStatus = "sem_pendencia" | "atencao" | "estourado";

/**
 * Limiares em horas — rascunho, sem alvo formal de SLA definido no briefing.
 * Ajustar quando a Antena1 definir uma meta real de tempo de resposta.
 */
export const SLA_ATENCAO_HOURS = 2;
export const SLA_ESTOURADO_HOURS = 4;

export interface SlaConversationInput {
  status: ConversationStatus;
  last_message_at: string | null;
}

/**
 * SLA só se aplica a conversas com status "novo": a última mensagem foi do
 * cliente (inbound) e ninguém respondeu ou marcou como ignorada ainda —
 * `last_message_at` é o relógio de quando ela chegou. Assim que alguém
 * responde (status vira "respondido") ou marca como ignorada, o SLA para
 * de contar.
 */
export function calculateSlaStatus(
  conversation: SlaConversationInput,
  now: Date = new Date(),
): SlaStatus {
  if (conversation.status !== "novo" || !conversation.last_message_at) return "sem_pendencia";

  const elapsedMs = now.getTime() - new Date(conversation.last_message_at).getTime();
  const elapsedHours = elapsedMs / (1000 * 60 * 60);

  if (elapsedHours >= SLA_ESTOURADO_HOURS) return "estourado";
  if (elapsedHours >= SLA_ATENCAO_HOURS) return "atencao";
  return "sem_pendencia";
}
