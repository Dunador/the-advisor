import { Injectable, inject } from '@angular/core';
import { GameState } from '../models/game-state';

export interface EvalContext {
  purchasedUpgrades: Set<string>;
  unlockedActions: string[];
}

type ConditionEvaluator = (
  value: unknown,
  state: GameState,
  context: EvalContext
) => boolean;

const CONDITIONS: Record<string, ConditionEvaluator> = {

  // Ruler understanding gates
  maxRulerUnderstanding: (val, state) =>
    state.rulerUnderstanding <= (val as number),

  minRulerUnderstanding: (val, state) =>
    state.rulerUnderstanding >= (val as number),

  // Suspicion gates
  minSuspicion: (val, state) =>
    state.suspicion >= (val as number),

  maxSuspicion: (val, state) =>
    state.suspicion <= (val as number),

  // Day gates
  minDay: (val, state) =>
    state.day >= (val as number),

  maxDay: (val, state) =>
    state.day <= (val as number),

  // Leverage gates
  minLeverage: (val, state) =>
    state.leverage >= (val as number),

  maxLeverage: (val, state) =>
    state.leverage <= (val as number),

  // Upgrade requirements
  requiresUpgrade: (val, _state, ctx) =>
    (val as string[]).every(id => ctx.purchasedUpgrades.has(id)),

  // Action unlock requirements
  requiresAction: (val, _state, ctx) =>
    (val as string[]).every(id => ctx.unlockedActions.includes(id)),

  // Favor gates
  minFavor: (val, state) =>
    state.favor >= (val as number),

  // Run-specific flags (extendable)
  rulerTrait: (val, state) =>
    state.ruler.trait === (val as string),
};

@Injectable({
  providedIn: 'root'
})
export class AvailabilityService {

  evaluate(
    conditions: Record<string, unknown> | undefined,
    state: GameState,
    context: EvalContext
  ): boolean {
    if (!conditions || Object.keys(conditions).length === 0) return true;

    return Object.entries(conditions).every(([key, value]) => {
      const evaluator = CONDITIONS[key];
      if (!evaluator) {
        console.warn(`[AvailabilityService] Unknown condition key: "${key}" — passing by default.`);
        return true;
      }
      return evaluator(value, state, context);
    });
  }

  registerCondition(key: string, evaluator: ConditionEvaluator): void {
    if (CONDITIONS[key]) {
      console.warn(`[AvailabilityService] Overwriting existing condition: "${key}"`);
    }
    CONDITIONS[key] = evaluator;
  }
}
