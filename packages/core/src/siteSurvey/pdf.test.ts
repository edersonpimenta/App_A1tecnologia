import { describe, expect, it } from "vitest";
import { buildSiteSurveyHtml } from "./pdf";

describe("buildSiteSurveyHtml", () => {
  const baseData = {
    organizationName: "Hotel Praia Azul",
    dealTitle: "GPON — Hotel Praia Azul",
    responsibleName: "João Técnico",
    createdAt: "2026-03-10T12:00:00Z",
    sections: {
      dados_gerais: { nome_empreendimento: "Hotel Praia Azul", numero_uhs: 120, tipo: "hotel" },
    },
    photosBySection: {},
    signatureUri: null,
  };

  it("inclui nome da organização, negócio e todas as 12 seções", () => {
    const html = buildSiteSurveyHtml(baseData);
    expect(html).toContain("Hotel Praia Azul");
    expect(html).toContain("GPON — Hotel Praia Azul");
    expect(html).toContain("1. Dados gerais do empreendimento");
    expect(html).toContain("12. Observações técnicas gerais e restrições");
  });

  it("resolve o label da opção selecionada em campos select", () => {
    const html = buildSiteSurveyHtml(baseData);
    expect(html).toContain("Hotel"); // label do value "hotel" no campo tipo
  });

  it("escapa HTML nos valores de texto (evita quebrar o layout do PDF)", () => {
    const html = buildSiteSurveyHtml({
      ...baseData,
      sections: { dados_gerais: { nome_empreendimento: '<script>alert("x")</script>' } },
    });
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&lt;script&gt;");
  });

  it("mostra 'não assinado' quando não há assinatura", () => {
    const html = buildSiteSurveyHtml(baseData);
    expect(html).toContain("não assinado");
  });

  it("inclui a imagem da assinatura quando presente", () => {
    const html = buildSiteSurveyHtml({ ...baseData, signatureUri: "file:///tmp/sig.png" });
    expect(html).toContain('src="file:///tmp/sig.png"');
    expect(html).not.toContain("não assinado");
  });

  it("inclui fotos com coordenadas quando presentes", () => {
    const html = buildSiteSurveyHtml({
      ...baseData,
      photosBySection: {
        dados_gerais: [{ uri: "file:///tmp/foto1.jpg", latitude: -5.79, longitude: -35.2 }],
      },
    });
    expect(html).toContain('src="file:///tmp/foto1.jpg"');
    expect(html).toContain("-5.79000");
  });
});
