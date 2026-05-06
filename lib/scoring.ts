export type ScoreLevel = 'high' | 'medium' | 'low';

export interface ScoreResult {
  score: number;
  level: ScoreLevel;
  label: string;
}

export function calculateLeadScore(budget: number): ScoreResult {
  if (budget > 20_000_000) {
    return { score: 90, level: 'high', label: 'High Priority' };
  } else if (budget >= 10_000_000) {
    return { score: 60, level: 'medium', label: 'Medium Priority' };
  } else {
    return { score: 20, level: 'low', label: 'Low Priority' };
  }
}

export function formatBudget(amount: number): string {
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(1)}M`;
  } else if (amount >= 1_000) {
    return `$${(amount / 1_000).toFixed(0)}K`;
  }
  return `$${amount}`;
}
