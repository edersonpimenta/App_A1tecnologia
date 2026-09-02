export interface MaterialUsage {
  productId: string;
  productName: string;
  plannedQuantity: number;
  consumedQuantity: number;
}

export interface MaterialOverrunResult extends MaterialUsage {
  overrunQuantity: number;
  isOverrun: boolean;
  /** % acima do previsto — null quando não havia previsão (planned = 0). */
  overrunPct: number | null;
}

/** Previsto x consumido, com alerta de estouro — seção 5.8 do briefing. */
export function calculateMaterialOverruns(usages: MaterialUsage[]): MaterialOverrunResult[] {
  return usages.map((usage) => {
    const overrunQuantity = Math.max(0, usage.consumedQuantity - usage.plannedQuantity);
    return {
      ...usage,
      overrunQuantity,
      isOverrun: overrunQuantity > 0,
      overrunPct:
        usage.plannedQuantity > 0 ? Math.round((overrunQuantity / usage.plannedQuantity) * 10000) / 100 : null,
    };
  });
}
