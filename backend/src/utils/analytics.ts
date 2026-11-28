export interface EngagementMetrics { likes: number; comments: number; shares: number; saves: number; }

export function calculateEngagementRate(metrics: EngagementMetrics, reach: number): number {
  if (reach <= 0) return 0;
  return ((metrics.likes + metrics.comments + metrics.shares + metrics.saves) / reach) * 100;
}

export function calculateGrowthRate(current: number, previous: number): number {
  if (previous === 0) return current === 0 ? 0 : 100;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function weightedAverage(values: Array<{ value: number; weight: number }>): number {
  const valid = values.filter(({ value, weight }) => Number.isFinite(value) && Number.isFinite(weight) && weight > 0);
  const weightTotal = valid.reduce((sum, item) => sum + item.weight, 0);
  return weightTotal === 0 ? 0 : valid.reduce((sum, item) => sum + item.value * item.weight, 0) / weightTotal;
}
