import { describe, expect, it } from "vitest";
import { calculateGoalProgress } from "./calculateGoalProgress";

describe("calculateGoalProgress", () => {
  it("calcula percentuais dentro da meta", () => {
    const progress = calculateGoalProgress(
      { target_value: 100000, target_deals_count: 10, target_activities_count: 40 },
      { value: 50000, dealsCount: 5, activitiesCount: 20 },
    );
    expect(progress.value.percentage).toBe(50);
    expect(progress.dealsCount.percentage).toBe(50);
    expect(progress.activitiesCount.percentage).toBe(50);
  });

  it("limita o percentual em 100 quando supera a meta", () => {
    const progress = calculateGoalProgress(
      { target_value: 10000, target_deals_count: null, target_activities_count: null },
      { value: 25000, dealsCount: 0, activitiesCount: 0 },
    );
    expect(progress.value.percentage).toBe(100);
  });

  it("retorna percentage null quando a meta não foi definida", () => {
    const progress = calculateGoalProgress(
      { target_value: null, target_deals_count: null, target_activities_count: null },
      { value: 1000, dealsCount: 3, activitiesCount: 8 },
    );
    expect(progress.value.percentage).toBeNull();
    expect(progress.dealsCount.percentage).toBeNull();
    expect(progress.activitiesCount.percentage).toBeNull();
  });

  it("retorna percentage null quando a meta é zero ou negativa", () => {
    const progress = calculateGoalProgress(
      { target_value: 0, target_deals_count: -1, target_activities_count: null },
      { value: 1000, dealsCount: 3, activitiesCount: 8 },
    );
    expect(progress.value.percentage).toBeNull();
    expect(progress.dealsCount.percentage).toBeNull();
  });
});
