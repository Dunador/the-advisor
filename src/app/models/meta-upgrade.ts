export type MetaBranch = 'political' | 'economic' | 'popular' | 'forbidden';

export interface MetaUpgradeCost {
  political: number;
  economic: number;
  popular: number;
  forbidden: number;
}

export interface MetaUpgradeEffects {
  startingLeverage?: number;
  startingFavor?: number;
  startingRulerUnderstanding?: number;
  startingRulerReveals?: number;
  upgradeCostReduction?: number;
  queueSizeBonus?: number;
  globalLeverageBonus?: number;
  passiveSuspicionReduction?: number;
}

export interface MetaUpgradeDefinition {
  id: string;
  name: string;
  branch: MetaBranch;
  description: string;
  flavorText: string;
  requires: string[];
  cost: MetaUpgradeCost;
  maxLevels: number;
  effects: MetaUpgradeEffects;
}

export interface AggregatedMetaEffects {
  startingLeverage: number;
  startingFavor: number;
  startingRulerUnderstanding: number;
  startingRulerReveals: number;
  upgradeCostReduction: number;
  queueSizeBonus: number;
  globalLeverageBonus: number;
  passiveSuspicionReduction: number;
}

interface MetaUpgradeFile {
  upgrades: MetaUpgradeDefinition[];
}

interface MetaUpgradeManifest {
  files: string[];
}

export type { MetaUpgradeFile, MetaUpgradeManifest };
