/**
 * Regra de detecção de conflito da sincronização offline (Fase 2).
 *
 * Cada edição local guarda `baseUpdatedAt`: o `updated_at` que o app tinha
 * a última vez que aquele registro foi confirmado com o servidor (último
 * pull ou push bem sucedido). Ao reenviar, comparamos com o `updated_at`
 * atual do servidor — se o servidor mudou depois da nossa base, alguém
 * editou o mesmo registro nesse meio tempo: é conflito, não sobrescreve
 * silenciosamente (fica para resolução manual — ver src/offline/conflicts.ts
 * no app).
 */
export function isConflict(
  serverUpdatedAt: string | null | undefined,
  baseUpdatedAt: string | null | undefined,
): boolean {
  if (!baseUpdatedAt) return false; // nunca sincronizado antes — nada para comparar
  if (!serverUpdatedAt) return false; // registro sumiu do servidor — upsert recria, não é conflito
  return new Date(serverUpdatedAt).getTime() > new Date(baseUpdatedAt).getTime();
}
