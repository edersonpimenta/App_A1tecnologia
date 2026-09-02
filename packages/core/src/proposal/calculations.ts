export interface ProposalLineItem {
  quantity: number;
  unitPrice: number;
  unitCost: number | null;
  /** Categoria "Recorrência" (ou mensalidade) entra em OPEX; o resto é CAPEX. */
  isRecurring: boolean;
}

export interface ProposalTotals {
  capexValue: number;
  opexValue: number;
  /** capex + opex, antes do desconto. */
  subtotal: number;
  totalAfterDiscount: number;
  totalCost: number;
  /** Margem sobre o valor já com desconto. Null se o total for zero (sem itens). */
  marginPct: number | null;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** CAPEX/OPEX/margem/desconto — seção 5.5 do briefing ("montador de
 * proposta... com cálculo de CAPEX, OPEX, margem e desconto"). */
export function calculateProposalTotals(items: ProposalLineItem[], discountPct: number): ProposalTotals {
  let capexValue = 0;
  let opexValue = 0;
  let totalCost = 0;

  for (const item of items) {
    const lineTotal = item.quantity * item.unitPrice;
    const lineCost = item.quantity * (item.unitCost ?? 0);
    if (item.isRecurring) {
      opexValue += lineTotal;
    } else {
      capexValue += lineTotal;
    }
    totalCost += lineCost;
  }

  const subtotal = capexValue + opexValue;
  const totalAfterDiscount = subtotal * (1 - discountPct / 100);
  const marginPct = totalAfterDiscount > 0 ? ((totalAfterDiscount - totalCost) / totalAfterDiscount) * 100 : null;

  return {
    capexValue: round2(capexValue),
    opexValue: round2(opexValue),
    subtotal: round2(subtotal),
    totalAfterDiscount: round2(totalAfterDiscount),
    totalCost: round2(totalCost),
    marginPct: marginPct !== null ? round2(marginPct) : null,
  };
}
