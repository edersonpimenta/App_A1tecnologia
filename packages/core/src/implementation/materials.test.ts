import { describe, expect, it } from "vitest";
import { calculateMaterialOverruns } from "./materials";

describe("calculateMaterialOverruns", () => {
  it("não marca estouro quando consumido está dentro do previsto", () => {
    const [result] = calculateMaterialOverruns([
      { productId: "1", productName: "ONT", plannedQuantity: 100, consumedQuantity: 90 },
    ]);
    expect(result.isOverrun).toBe(false);
    expect(result.overrunQuantity).toBe(0);
  });

  it("marca estouro e calcula a quantidade e o percentual excedente", () => {
    const [result] = calculateMaterialOverruns([
      { productId: "1", productName: "ONT", plannedQuantity: 100, consumedQuantity: 120 },
    ]);
    expect(result.isOverrun).toBe(true);
    expect(result.overrunQuantity).toBe(20);
    expect(result.overrunPct).toBe(20);
  });

  it("percentual de estouro é null quando não havia previsão (planned = 0)", () => {
    const [result] = calculateMaterialOverruns([
      { productId: "1", productName: "Cabo extra", plannedQuantity: 0, consumedQuantity: 10 },
    ]);
    expect(result.isOverrun).toBe(true);
    expect(result.overrunPct).toBeNull();
  });

  it("consumo exatamente igual ao previsto não é estouro", () => {
    const [result] = calculateMaterialOverruns([
      { productId: "1", productName: "ONT", plannedQuantity: 50, consumedQuantity: 50 },
    ]);
    expect(result.isOverrun).toBe(false);
  });
});
