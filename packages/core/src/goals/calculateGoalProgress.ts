export interface GoalTargets {
  target_value: number | null;
  target_deals_count: number | null;
  target_activities_count: number | null;
}

export interface GoalActuals {
  value: number;
  dealsCount: number;
  activitiesCount: number;
}

export interface GoalProgressDimension {
  target: number | null;
  actual: number;
  /** 0-100, arredondado; null quando a meta não foi definida para essa dimensão. */
  percentage: number | null;
}

export interface GoalProgress {
  value: GoalProgressDimension;
  dealsCount: GoalProgressDimension;
  activitiesCount: GoalProgressDimension;
}

function progressFor(target: number | null, actual: number): GoalProgressDimension {
  if (target === null || target <= 0) return { target, actual, percentage: null };
  return { target, actual, percentage: Math.round(Math.min(actual / target, 1) * 100) };
}

/** Puro — compara metas mensais (Goal) com o realizado (deals ganhos, atividades concluídas). */
export function calculateGoalProgress(targets: GoalTargets, actuals: GoalActuals): GoalProgress {
  return {
    value: progressFor(targets.target_value, actuals.value),
    dealsCount: progressFor(targets.target_deals_count, actuals.dealsCount),
    activitiesCount: progressFor(targets.target_activities_count, actuals.activitiesCount),
  };
}
