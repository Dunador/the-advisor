import { Ruler } from './ruler';
import { PrestigePathOption } from './prestige-meta';

export interface DaySummaryEntry {
  text: string;
  type: 'action' | 'warning' | 'event' | 'passive' | 'positive';
}

export interface ExecutionDaySummary {
  day: number;
  entries: DaySummaryEntry[];
}

export interface RunEndState {
  type: 'voluntary' | 'forced';
  daysCompleted: number;
  totalLeverageEarned: number;
  currencyEarned: number;
  pathOptions: PrestigePathOption[];
}

export interface GameState {
  day: number;
  leverage: number;
  suspicion: number;
  delayedRisk: number;
  favor: number;
  rulerUnderstanding: number;
  ruler: Ruler;
  actionQueue: string[];
  pendingQueue: string[];
  executionSummary: ExecutionDaySummary[];
  executionSummaryVisible: boolean;
  totalLeverageEarned: number;
  runEndState: RunEndState | null;
}
