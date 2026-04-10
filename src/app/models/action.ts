export type ActionCategory = 'counsel' | 'maneuver' | 'scheme';

export type ActionEffect = {
  leverageGain?: number;
  immediateRisk?: number;
  delayedRisk?: number;
  favorGain?: number;
  rulerUnderstandingGain?: number;
  nobleTrustReduction?: number;
  suspicionReduction?: number;
  suspicionReductionPercent?: number;
  leverageCost?: number;
};

export interface Action {
  id: string;
  name: string;
  category: ActionCategory;
  description: string;
  flavorText: string;
  effect: ActionEffect;
  unlocked: boolean;
  availability?: Record<string, unknown>;
}
