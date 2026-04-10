import { GameState } from "./game-state";

export interface SaveData {
  version: 3;
  gameState: GameState;
  upgradeRunState: {
    purchasedIds: string[];
    lockedIds: string[];
    upgradeCount: number;
  };
}

export const SAVE_KEY = 'advisor-save';
export const SAVE_VERSION = 3;
