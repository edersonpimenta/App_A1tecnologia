import { describe, expect, it } from "vitest";
import { SITE_SURVEY_SECTIONS, calculateSiteSurveyProgress } from "./checklist";

describe("SITE_SURVEY_SECTIONS", () => {
  it("tem exatamente 12 seções, cada uma com pelo menos um campo", () => {
    expect(SITE_SURVEY_SECTIONS).toHaveLength(12);
    for (const section of SITE_SURVEY_SECTIONS) {
      expect(section.fields.length).toBeGreaterThan(0);
    }
  });

  it("cada chave de seção e cada id de campo dentro dela é único", () => {
    const sectionKeys = SITE_SURVEY_SECTIONS.map((s) => s.key);
    expect(new Set(sectionKeys).size).toBe(sectionKeys.length);

    for (const section of SITE_SURVEY_SECTIONS) {
      const fieldIds = section.fields.map((f) => f.id);
      expect(new Set(fieldIds).size).toBe(fieldIds.length);
    }
  });

  it("todo campo do tipo select declara opções", () => {
    for (const section of SITE_SURVEY_SECTIONS) {
      for (const field of section.fields) {
        if (field.type === "select") {
          expect(field.options?.length).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe("calculateSiteSurveyProgress", () => {
  it("retorna 0% para respostas vazias", () => {
    expect(calculateSiteSurveyProgress({}).percent).toBe(0);
  });

  it("retorna 100% quando todos os campos estão preenchidos", () => {
    const answers: Record<string, Record<string, unknown>> = {};
    for (const section of SITE_SURVEY_SECTIONS) {
      answers[section.key] = {};
      for (const field of section.fields) {
        answers[section.key][field.id] = field.type === "number" ? 1 : field.type === "boolean" ? true : "x";
      }
    }
    expect(calculateSiteSurveyProgress(answers).percent).toBe(100);
  });

  it("ignora strings vazias/só espaço como não preenchidas", () => {
    const progress = calculateSiteSurveyProgress({
      dados_gerais: { nome_empreendimento: "   ", numero_uhs: 50 },
    });
    expect(progress.filledFields).toBe(1);
  });

  it("conta valor booleano false como preenchido (é uma resposta válida)", () => {
    const progress = calculateSiteSurveyProgress({
      infraestrutura_civil: { possui_dutos: false },
    });
    expect(progress.filledFields).toBe(1);
  });
});
