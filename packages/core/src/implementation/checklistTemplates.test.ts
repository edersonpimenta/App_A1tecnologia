import { describe, expect, it } from "vitest";
import {
  INSTALLATION_CHECKLIST_TEMPLATES,
  SERVICE_TYPE_LABELS,
  calculateChecklistProgress,
} from "./checklistTemplates";

describe("INSTALLATION_CHECKLIST_TEMPLATES", () => {
  it("tem um template não vazio para cada tipo de serviço rotulado", () => {
    for (const serviceType of Object.keys(SERVICE_TYPE_LABELS)) {
      expect(INSTALLATION_CHECKLIST_TEMPLATES[serviceType as keyof typeof INSTALLATION_CHECKLIST_TEMPLATES].length).toBeGreaterThan(0);
    }
  });
});

describe("calculateChecklistProgress", () => {
  it("retorna 0% para checklist vazia", () => {
    expect(calculateChecklistProgress([]).percent).toBe(0);
  });

  it("calcula a porcentagem de itens concluídos", () => {
    const progress = calculateChecklistProgress([{ done: true }, { done: true }, { done: false }, { done: false }]);
    expect(progress.done).toBe(2);
    expect(progress.total).toBe(4);
    expect(progress.percent).toBe(50);
  });

  it("100% quando todos os itens estão concluídos", () => {
    expect(calculateChecklistProgress([{ done: true }, { done: true }]).percent).toBe(100);
  });
});
