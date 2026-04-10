import { Injectable, inject, computed } from '@angular/core';
import { GameStateService } from './game-state';
import { UpgradesService } from './upgrades';
import { AvailabilityService, EvalContext } from './availability';
import { Action } from '../models/action';
import { GameState } from '../models/game-state';

@Injectable({
  providedIn: 'root'
})
export class GameEngineService {

  private gs = inject(GameStateService);
  private us = inject(UpgradesService);
  private availability = inject(AvailabilityService);

  getState(): GameState {
    return this.gs.getState();
  }

  getEvalContext(): EvalContext {
    return {
      purchasedUpgrades: new Set(
        this.us.purchasedUpgrades().map(u => u.id)
      ),
      unlockedActions: this.us.activeEffects().unlockedActions
    };
  }

  readonly visibleUpgrades = computed(() => {
    return this.us.getVisibleUpgrades(
      this.gs.getState(),
      this.getEvalContext(),
      this.availability
    );
  });

  isActionAvailable(action: Action): boolean {
    const isUnlocked = action.unlocked ||
      this.us.activeEffects().unlockedActions.includes(action.id);
    if (!isUnlocked) return false;

    return this.availability.evaluate(
      action.availability,
      this.gs.getState(),
      this.getEvalContext()
    );
  }
}
