import { describe, expect, it } from "vitest";
import { calculateLeadScore, classify } from "./calculateScore";

describe("calculateLeadScore", () => {
  it("classifica como quente um lead grande, com orçamento, decisor e urgência", () => {
    const result = calculateLeadScore({
      unitsCount: 200,
      hasBudget: true,
      hasIdentifiedDecisionMaker: true,
      timelineDays: 20,
      currentInfraInsufficient: true,
      isReferralOrExistingClient: true,
    });
    expect(result.classification).toBe("quente");
    expect(result.score).toBeGreaterThanOrEqual(70);
  });

  it("classifica como frio um lead pequeno sem sinais de compra", () => {
    const result = calculateLeadScore({
      unitsCount: 10,
      hasBudget: false,
      hasIdentifiedDecisionMaker: false,
      timelineDays: null,
      currentInfraInsufficient: false,
      isReferralOrExistingClient: false,
    });
    expect(result.classification).toBe("frio");
  });

  it("nunca retorna score fora do intervalo 0-100", () => {
    const result = calculateLeadScore({
      unitsCount: 500,
      hasBudget: true,
      hasIdentifiedDecisionMaker: true,
      timelineDays: 1,
      currentInfraInsufficient: true,
      isReferralOrExistingClient: true,
    });
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it.each([
    [80, "quente"],
    [50, "morno"],
    [10, "frio"],
  ] as const)("classify(%i) === %s", (score, expected) => {
    expect(classify(score)).toBe(expected);
  });
});
