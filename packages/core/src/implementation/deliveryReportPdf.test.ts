import { describe, expect, it } from "vitest";
import { buildDeliveryReportHtml } from "./deliveryReportPdf";

describe("buildDeliveryReportHtml", () => {
  const baseData = {
    organizationName: "Hotel Praia Azul",
    dealTitle: "GPON — Hotel Praia Azul",
    scope: "Instalação de infraestrutura GPON completa",
    checklists: [
      {
        serviceTypeLabel: "GPON",
        items: [
          { label: "Instalação da OLT", done: true, photoUri: "file:///tmp/olt.jpg" },
          { label: "Teste de velocidade", done: false, photoUri: null },
        ],
      },
    ],
    materials: [{ productId: "1", productName: "ONT GPON", plannedQuantity: 100, consumedQuantity: 110 }],
    occurrences: [{ description: "Sala técnica sem energia estabilizada", resolved: false }],
    acceptedBy: null,
    acceptedAt: null,
  };

  it("inclui organização, negócio e checklist", () => {
    const html = buildDeliveryReportHtml(baseData);
    expect(html).toContain("Hotel Praia Azul");
    expect(html).toContain("Checklist — GPON");
    expect(html).toContain("Instalação da OLT");
  });

  it("mostra estouro de material quando consumido excede o previsto", () => {
    const html = buildDeliveryReportHtml(baseData);
    expect(html).toContain("Estouro (+10)");
  });

  it("não mostra estouro quando consumido está dentro do previsto", () => {
    const html = buildDeliveryReportHtml({
      ...baseData,
      materials: [{ productId: "1", productName: "ONT GPON", plannedQuantity: 100, consumedQuantity: 90 }],
    });
    expect(html).not.toContain("Estouro");
  });

  it("mostra 'ainda não assinado' quando não há aceite", () => {
    const html = buildDeliveryReportHtml(baseData);
    expect(html).toContain("ainda não assinado");
  });

  it("mostra quem aceitou quando o termo foi assinado", () => {
    const html = buildDeliveryReportHtml({ ...baseData, acceptedBy: "Maria Silva", acceptedAt: "2026-03-10T00:00:00Z" });
    expect(html).toContain("Maria Silva");
    expect(html).not.toContain("ainda não assinado");
  });

  it("escapa HTML no escopo", () => {
    const html = buildDeliveryReportHtml({ ...baseData, scope: '<script>alert(1)</script>' });
    expect(html).not.toContain("<script>alert");
  });
});
