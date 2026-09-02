import { describe, expect, it } from "vitest";
import { calculateProposalTotals } from "./calculations";

describe("calculateProposalTotals", () => {
  it("separa itens recorrentes (OPEX) dos demais (CAPEX)", () => {
    const totals = calculateProposalTotals(
      [
        { quantity: 2, unitPrice: 350, unitCost: 210, isRecurring: false }, // ONTs
        { quantity: 1, unitPrice: 500, unitCost: null, isRecurring: true }, // mensalidade
      ],
      0,
    );
    expect(totals.capexValue).toBe(700);
    expect(totals.opexValue).toBe(500);
    expect(totals.subtotal).toBe(1200);
  });

  it("aplica o desconto sobre o subtotal (capex + opex)", () => {
    const totals = calculateProposalTotals(
      [{ quantity: 1, unitPrice: 1000, unitCost: 600, isRecurring: false }],
      10,
    );
    expect(totals.totalAfterDiscount).toBe(900);
  });

  it("calcula a margem sobre o valor já com desconto", () => {
    const totals = calculateProposalTotals(
      [{ quantity: 1, unitPrice: 1000, unitCost: 600, isRecurring: false }],
      0,
    );
    // (1000 - 600) / 1000 = 40%
    expect(totals.marginPct).toBe(40);
  });

  it("retorna margem nula quando não há itens (evita divisão por zero)", () => {
    const totals = calculateProposalTotals([], 0);
    expect(totals.marginPct).toBeNull();
    expect(totals.subtotal).toBe(0);
  });

  it("trata unitCost nulo como custo zero (produto sem custo cadastrado)", () => {
    const totals = calculateProposalTotals(
      [{ quantity: 3, unitPrice: 100, unitCost: null, isRecurring: false }],
      0,
    );
    expect(totals.totalCost).toBe(0);
    expect(totals.marginPct).toBe(100);
  });

  it("desconto de 100% zera o total e a margem fica negativa (não quebra)", () => {
    const totals = calculateProposalTotals(
      [{ quantity: 1, unitPrice: 1000, unitCost: 600, isRecurring: false }],
      100,
    );
    expect(totals.totalAfterDiscount).toBe(0);
    expect(totals.marginPct).toBeNull();
  });
});
