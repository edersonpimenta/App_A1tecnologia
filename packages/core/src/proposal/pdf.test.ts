import { describe, expect, it } from "vitest";
import { buildProposalHtml } from "./pdf";
import { calculateProposalTotals } from "./calculations";

describe("buildProposalHtml", () => {
  const totals = calculateProposalTotals(
    [{ quantity: 2, unitPrice: 350, unitCost: 210, isRecurring: false }],
    10,
  );

  const baseData = {
    organizationName: "Hotel Praia Azul",
    dealTitle: "GPON — Hotel Praia Azul",
    version: 1,
    scope: "Fornecimento e instalação de infraestrutura GPON",
    items: [{ productName: "ONT GPON", category: "GPON", quantity: 2, unitPrice: 350 }],
    totals,
    discountPct: 10,
    validUntil: "2026-04-30",
    includeArchitectureComparison: false,
  };

  it("inclui organização, negócio, versão e itens", () => {
    const html = buildProposalHtml(baseData);
    expect(html).toContain("Hotel Praia Azul");
    expect(html).toContain("GPON — Hotel Praia Azul");
    expect(html).toContain("Versão 1");
    expect(html).toContain("ONT GPON");
  });

  it("não inclui o bloco de comparativo quando include_architecture_comparison é false", () => {
    const html = buildProposalHtml(baseData);
    expect(html).not.toContain("Comparativo de arquitetura");
  });

  it("inclui o bloco de comparativo quando pedido", () => {
    const html = buildProposalHtml({ ...baseData, includeArchitectureComparison: true });
    expect(html).toContain("Comparativo de arquitetura");
    expect(html).toContain("Wi-Fi em corredor");
  });

  it("escapa HTML no escopo (evita quebrar o PDF com texto do usuário)", () => {
    const html = buildProposalHtml({ ...baseData, scope: '<img src=x onerror="alert(1)">' });
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img");
  });

  it("mostra a linha de desconto só quando discountPct > 0", () => {
    const withDiscount = buildProposalHtml(baseData);
    const withoutDiscount = buildProposalHtml({
      ...baseData,
      discountPct: 0,
      totals: calculateProposalTotals([{ quantity: 2, unitPrice: 350, unitCost: 210, isRecurring: false }], 0),
    });
    expect(withDiscount).toContain("Desconto (10%)");
    expect(withoutDiscount).not.toContain("Desconto");
  });
});
