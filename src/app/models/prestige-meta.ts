export type PrestigePath = 'political' | 'economic' | 'popular' | 'forbidden';

export interface PrestigePathOption {
  path: PrestigePath;
  label: string;
  description: string;
  currencyName: string;
}

export interface PrestigeMeta {
  prestigeCount: number;
  politicalCapital: number;
  economicInfluence: number;
  popularSupport: number;
  forbiddenKnowledge: number;
  metaUpgrades: Record<string, number>; // id → current level purchased
}
