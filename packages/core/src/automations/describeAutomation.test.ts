import { describe, expect, it } from "vitest";
import { coerceAutomationConditionValue, describeAutomation } from "./describeAutomation";

describe("describeAutomation", () => {
  it("descreve automação sem condição e sem ação", () => {
    const text = describeAutomation({
      trigger_type: "deal_estagio_mudou",
      condition: { rules: [] },
      actions: [],
    });
    expect(text).toBe("Quando um negócio muda de estágio, sempre: nenhuma ação configurada.");
  });

  it("descreve automação com uma regra de condição", () => {
    const text = describeAutomation({
      trigger_type: "proposta_aceita",
      condition: { rules: [{ field: "capex_value", operator: "gt", value: 50000 }] },
      actions: [],
    });
    expect(text).toBe(
      "Quando uma proposta é aceita, se capex_value maior que 50000: nenhuma ação configurada.",
    );
  });

  it("descreve automação com múltiplas regras e uma ação criar_atividade", () => {
    const text = describeAutomation({
      trigger_type: "deal_perdido",
      condition: {
        rules: [
          { field: "lost_reason", operator: "eq", value: "preco" },
          { field: "estimated_value", operator: "gt", value: 10000 },
        ],
      },
      actions: [{ type: "criar_atividade", outcome: "Ligar para entender motivo", dueInDays: 2 }],
    });
    expect(text).toBe(
      'Quando um negócio é perdido, se lost_reason igual a preco e estimated_value maior que 10000: criar atividade "Ligar para entender motivo" em 2 dia(s).',
    );
  });
});

describe("coerceAutomationConditionValue", () => {
  it("converte texto numérico para number", () => {
    expect(coerceAutomationConditionValue("60000")).toBe(60000);
    expect(coerceAutomationConditionValue(" 12.5 ")).toBe(12.5);
  });

  it("converte true/false para boolean", () => {
    expect(coerceAutomationConditionValue("true")).toBe(true);
    expect(coerceAutomationConditionValue("false")).toBe(false);
  });

  it("mantém texto não numérico como string", () => {
    expect(coerceAutomationConditionValue("preco")).toBe("preco");
  });
});
