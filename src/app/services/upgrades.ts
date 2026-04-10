import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AvailabilityService, EvalContext } from './availability';
import { GameState } from '../models/game-state';

export interface UpgradeEffect {
  passiveLeveragePerDay?: number;
  dailySuspicionChance?: { chance: number; amount: number };
  passiveSuspicionMultiplier?: number;
  categoryLeverageBonus?: { [category: string]: number };
  globalRiskReduction?: number;
  rulerUnderstandingBonus?: number;
  passiveRulerUnderstandingPerDay?: number;
  unlocksAction?: string;
  enhancedSuspicionLabels?: boolean;
  delayedRiskReduction?: number;
  shiftBlamePercentBonus?: number;
}

export interface UpgradeDefinition {
  id: string;
  name: string;
  branch: string;
  description: string;
  flavorText: string;
  shortEffect: string;
  baseCost: number;
  requires: string[];
  locks: string[];
  replaces: string | null;
  unlocks: string[];
  effects: UpgradeEffect;
  availability?: Record<string, unknown>;
}

interface UpgradeManifest {
  files: string[];
}

interface UpgradeFile {
  upgrades: UpgradeDefinition[];
}

@Injectable({
  providedIn: 'root'
})
export class UpgradesService {

  private http = inject(HttpClient);
  private basePath = 'data/upgrades';

  // All loaded definitions
  private definitions = signal<UpgradeDefinition[]>([]);

  // Player state for this run
  private purchasedIds = signal<Set<string>>(new Set());
  private lockedIds = signal<Set<string>>(new Set());
  private upgradeCount = signal<number>(0);

  // Cost multiplier
  private readonly BASE_MULTIPLIER = 1.6;

  readonly loaded = signal(false);

  readonly purchasedUpgrades = computed(() => {
    const purchased = this.purchasedIds();
    return this.definitions().filter(d => purchased.has(d.id));
  });

  readonly currentCost = computed(() => {
    return Math.round(
      25 * Math.pow(this.BASE_MULTIPLIER, this.upgradeCount())
    );
  });

  // Computed aggregate effects from all purchased upgrades
  readonly activeEffects = computed(() => {
    return this.aggregateEffects(this.purchasedUpgrades());
  });

  async loadUpgrades(): Promise<void> {
    try {
      const manifest = await firstValueFrom(
        this.http.get<UpgradeManifest>(`${this.basePath}/index.json`)
      );

      const fileLoads = manifest.files.map(filename =>
        firstValueFrom(
          this.http.get<UpgradeFile>(`${this.basePath}/${filename}`)
        )
      );

      const results = await Promise.all(fileLoads);
      const allUpgrades = results.flatMap(r => r.upgrades);
      this.definitions.set(allUpgrades);
      this.loaded.set(true);
    } catch (error) {
      console.error('Failed to load upgrades:', error);
    }
  }

  getDefinition(id: string): UpgradeDefinition | undefined {
    return this.definitions().find(d => d.id === id);
  }

  getWouldLock(
    upgradeId: string,
    visibleUpgrades: UpgradeDefinition[]
  ): UpgradeDefinition[] {
    const def = this.getDefinition(upgradeId);
    if (!def) return [];
    return def.locks
      .map(id => this.getDefinition(id))
      .filter((d): d is UpgradeDefinition =>
        d !== undefined && visibleUpgrades.some(v => v.id === d.id)
      );
  }

  canAfford(cost: number, leverage: number): boolean {
    return leverage >= cost;
  }

  purchase(upgradeId: string, costOverride?: number): {
    success: boolean;
    leverageCost: number;
    replacedId: string | null;
  } {
    const def = this.getDefinition(upgradeId);
    if (!def) return { success: false, leverageCost: 0, replacedId: null };

    const cost = costOverride ?? this.currentCost();

    // Apply locks
    const newLocked = new Set(this.lockedIds());
    def.locks.forEach(id => newLocked.add(id));

    // Apply purchased
    const newPurchased = new Set(this.purchasedIds());
    newPurchased.add(upgradeId);

    // Handle replacement — remove replaced upgrade from purchased and lock it
    if (def.replaces) {
      newPurchased.delete(def.replaces);
      newLocked.add(def.replaces);
    }

    this.lockedIds.set(newLocked);
    this.purchasedIds.set(newPurchased);
    this.upgradeCount.update(c => c + 1);

    return {
      success: true,
      leverageCost: cost,
      replacedId: def.replaces
    };
  }

  resetRun(): void {
    this.purchasedIds.set(new Set());
    this.lockedIds.set(new Set());
    this.upgradeCount.set(0);
  }

  getVisibleUpgrades(
    state: GameState,
    context: EvalContext,
    availabilityService: AvailabilityService
  ): UpgradeDefinition[] {
    const purchased = this.purchasedIds();
    const locked = this.lockedIds();

    return this.definitions().filter(def => {
      if (locked.has(def.id)) return false;
      if (purchased.has(def.id)) return false;
      if (!def.requires.every(req => purchased.has(req))) return false;
      return availabilityService.evaluate(def.availability, state, context);
    });
  }

  getRunState(): { purchasedIds: string[]; lockedIds: string[]; upgradeCount: number } {
    return {
      purchasedIds: Array.from(this.purchasedIds()),
      lockedIds: Array.from(this.lockedIds()),
      upgradeCount: this.upgradeCount()
    };
  }

  restoreRunState(state: { purchasedIds: string[]; lockedIds: string[]; upgradeCount: number }): void {
    this.purchasedIds.set(new Set(state.purchasedIds));
    this.lockedIds.set(new Set(state.lockedIds));
    this.upgradeCount.set(state.upgradeCount);
  }

  private aggregateEffects(upgrades: UpgradeDefinition[]): {
    passiveLeveragePerDay: number;
    passiveSuspicionMultiplier: number;
    dailySuspicionChances: { chance: number; amount: number }[];
    categoryLeverageBonus: { [key: string]: number };
    globalRiskReduction: number;
    rulerUnderstandingBonus: number;
    passiveRulerUnderstandingPerDay: number;
    unlockedActions: string[];
    enhancedSuspicionLabels: boolean;
    delayedRiskReduction: number;
    shiftBlamePercentBonus: number;
  } {
    const result = {
      passiveLeveragePerDay: 0,
      passiveSuspicionMultiplier: 1.0,
      dailySuspicionChances: [] as { chance: number; amount: number }[],
      categoryLeverageBonus: {} as { [key: string]: number },
      globalRiskReduction: 0,
      rulerUnderstandingBonus: 0,
      passiveRulerUnderstandingPerDay: 0,
      unlockedActions: [] as string[],
      enhancedSuspicionLabels: false,
      delayedRiskReduction: 0,
      shiftBlamePercentBonus: 0
    };

    for (const upgrade of upgrades) {
      const e = upgrade.effects;

      if (e.passiveLeveragePerDay) {
        result.passiveLeveragePerDay += e.passiveLeveragePerDay;
      }
      if (e.passiveSuspicionMultiplier) {
        result.passiveSuspicionMultiplier *= e.passiveSuspicionMultiplier;
      }
      if (e.dailySuspicionChance) {
        result.dailySuspicionChances.push(e.dailySuspicionChance);
      }
      if (e.categoryLeverageBonus) {
        for (const [cat, bonus] of Object.entries(e.categoryLeverageBonus)) {
          result.categoryLeverageBonus[cat] =
            (result.categoryLeverageBonus[cat] ?? 0) + bonus;
        }
      }
      if (e.globalRiskReduction) {
        result.globalRiskReduction += e.globalRiskReduction;
      }
      if (e.rulerUnderstandingBonus) {
        result.rulerUnderstandingBonus += e.rulerUnderstandingBonus;
      }
      if (e.passiveRulerUnderstandingPerDay) {
        result.passiveRulerUnderstandingPerDay += e.passiveRulerUnderstandingPerDay;
      }
      if (e.unlocksAction) {
        result.unlockedActions.push(e.unlocksAction);
      }
      if (e.enhancedSuspicionLabels) {
        result.enhancedSuspicionLabels = true;
      }
      if (e.delayedRiskReduction) {
        result.delayedRiskReduction += e.delayedRiskReduction;
      }
      if (e.shiftBlamePercentBonus) {
        result.shiftBlamePercentBonus += e.shiftBlamePercentBonus;
      }
    }

    return result;
  }
}

