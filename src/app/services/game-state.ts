import { Injectable, signal, computed, inject } from '@angular/core';
import { GameState, DaySummaryEntry, ExecutionDaySummary, RunEndState } from '../models/game-state';
import { Ruler, RulerTrait } from '../models/ruler';
import { RulerContext, SummaryBuilderService } from './summary-builder';
import { ActionsLoaderService } from './actions-loader';
import { UpgradesService } from './upgrades';
import { MetaUpgradesService } from './meta-upgrades';
import { RULER_TRAIT_CONFIGS } from '../models/ruler-traits';
import { SAVE_KEY, SAVE_VERSION, SaveData } from '../models/save-data';
import { PrestigePath, PrestigePathOption, PrestigeMeta } from '../models/prestige-meta';

@Injectable({
  providedIn: 'root'
})
export class GameStateService {

  private summaryBuilder = inject(SummaryBuilderService);
  private upgradesService = inject(UpgradesService);
  private metaUpgradesService = inject(MetaUpgradesService);
  private actionsLoader = inject(ActionsLoaderService);

  private readonly META_KEY = 'advisor-meta';
  private meta = signal<PrestigeMeta>(this.loadMeta());
  private metaScreenActive = signal(false);

  private state = signal<GameState>({
    day: 1,
    leverage: 0,
    suspicion: 0,
    delayedRisk: 0,
    favor: 0,
    rulerUnderstanding: 0,
    ruler: this.generateRuler(),
    actionQueue: [],
    pendingQueue: [],
    executionSummary: [],
    executionSummaryVisible: false,
    totalLeverageEarned: 0,
    runEndState: null
  });

  // ── Computed signals ──────────────────────────────────────────────────────

  readonly day = computed(() => this.state().day);
  readonly leverage = computed(() => this.state().leverage);
  readonly suspicion = computed(() => this.state().suspicion);
  readonly suspicionLabel = computed(() => {
    const s = this.state().suspicion;
    if (s >= 81) return 'Marked';
    if (s >= 61) return 'Endangered';
    if (s >= 41) return 'Suspected';
    if (s >= 26) return 'Watched';
    if (s >= 11) return 'Mildly Curious';
    return 'Unremarkable';
  });
  readonly favor = computed(() => this.state().favor);
  readonly rulerUnderstanding = computed(() => this.state().rulerUnderstanding);
  readonly rulerName = computed(() => this.state().ruler.name);
  readonly rulerReveals = computed(() =>
    this.state().ruler.reveals.filter(r => r.revealed)
  );
  readonly rulerPronoun = computed(() => {
    const name = this.state().ruler.name;
    return name.startsWith('Queen') ? 'her' : 'his';
  });
  readonly rulerTitle = computed(() => {
    const name = this.state().ruler.name;
    return name.startsWith('Queen') ? 'the queen' : 'the king';
  });
  readonly rulerFormalTitle = computed(() => {
    const name = this.state().ruler.name;
    return name.startsWith('Queen') ? 'Her Majesty' : 'His Majesty';
  });

  readonly actionQueue = computed(() => this.state().actionQueue);
  readonly pendingQueue = computed(() => this.state().pendingQueue);
  readonly executionSummary = computed(() => this.state().executionSummary);
  readonly executionSummaryVisible = computed(() => this.state().executionSummaryVisible);

  readonly runEndState = computed(() => this.state().runEndState);
  readonly prestigeAvailable = computed(() => {
    const s = this.state();
    return s.day >= 15 && s.totalLeverageEarned >= 100 && !s.runEndState;
  });
  readonly prestigeMeta = this.meta.asReadonly();
  readonly isMetaScreenActive = this.metaScreenActive.asReadonly();
  readonly metaEffects = computed(() =>
    this.metaUpgradesService.activeEffects(this.meta().metaUpgrades)
  );
  readonly queueMaxSize = computed(() => 5 + this.metaEffects().queueSizeBonus);
  readonly currentUpgradeCost = computed(() => {
    const base = this.upgradesService.currentCost();
    const reduction = this.metaEffects().upgradeCostReduction;
    return Math.max(1, Math.round(base * (1 - reduction)));
  });

  // ── Queue management ──────────────────────────────────────────────────────

  addToQueue(actionId: string): void {
    if (this.state().actionQueue.length >= this.queueMaxSize()) return;
    this.state.update(s => ({ ...s, actionQueue: [...s.actionQueue, actionId] }));
  }

  removeFromQueue(index: number): void {
    this.state.update(s => {
      const q = [...s.actionQueue];
      q.splice(index, 1);
      return { ...s, actionQueue: q };
    });
  }

  moveInQueue(fromIndex: number, toIndex: number): void {
    this.state.update(s => {
      const q = [...s.actionQueue];
      const [item] = q.splice(fromIndex, 1);
      q.splice(toIndex, 0, item);
      return { ...s, actionQueue: q };
    });
  }

  clearQueue(): void {
    this.state.update(s => ({ ...s, actionQueue: [], pendingQueue: [] }));
  }

  continueQueue(): void {
    const pending = this.state().pendingQueue;
    if (pending.length === 0) return;
    this.state.update(s => ({ ...s, actionQueue: [...s.pendingQueue], pendingQueue: [] }));
    this.executeQueue();
  }

  toggleExecutionSummary(): void {
    this.state.update(s => ({ ...s, executionSummaryVisible: !s.executionSummaryVisible }));
  }

  // ── Queue execution ───────────────────────────────────────────────────────

  executeQueue(): void {
    const queue = [...this.state().actionQueue];
    if (queue.length === 0) return;

    const executionSummary: ExecutionDaySummary[] = [];
    let workingState: GameState = { ...this.state() };
    let interrupted = false;
    let processedCount = 0;

    for (const actionId of queue) {
      const { next, summary, runEnded } = this.resolveSingleDay(workingState, actionId);
      executionSummary.push({ day: workingState.day, entries: summary });
      workingState = next;
      processedCount++;

      if (runEnded) {
        interrupted = true;
        break;
      }
    }

    const pendingQueue = interrupted ? queue.slice(processedCount) : [];

    this.state.set({
      ...workingState,
      actionQueue: [],
      pendingQueue,
      executionSummary,
      executionSummaryVisible: true
    });

    this.save();
  }

  // ── Prestige ──────────────────────────────────────────────────────────────

  triggerVoluntaryPrestige(): void {
    this.state.update(s => ({
      ...s,
      actionQueue: [],
      pendingQueue: [],
      runEndState: {
        type: 'voluntary',
        daysCompleted: s.day - 1,
        totalLeverageEarned: s.totalLeverageEarned,
        currencyEarned: this.calculatePrestigeCurrency(s.day - 1, s.totalLeverageEarned, false),
        pathOptions: this.getPathOptions()
      }
    }));
    this.save();
  }

  confirmPrestige(path: PrestigePath): void {
    const s = this.state();
    if (!s.runEndState) return;

    const updatedMeta = { ...this.meta() };
    updatedMeta.prestigeCount++;

    switch (path) {
      case 'political': updatedMeta.politicalCapital   += s.runEndState.currencyEarned; break;
      case 'economic':  updatedMeta.economicInfluence  += s.runEndState.currencyEarned; break;
      case 'popular':   updatedMeta.popularSupport     += s.runEndState.currencyEarned; break;
      case 'forbidden': updatedMeta.forbiddenKnowledge += s.runEndState.currencyEarned; break;
    }

    this.meta.set(updatedMeta);
    this.saveMeta();
    this.metaScreenActive.set(true);
  }

  purchaseMetaUpgrade(id: string): void {
    const updated = this.metaUpgradesService.purchase(id, this.meta());
    this.meta.set(updated);
    this.saveMeta();
  }

  startNewRun(): void {
    const effects = this.metaEffects();
    const ruler = this.generateRuler();

    // Apply startingRulerReveals — force-reveal that many insights in order
    const rulerWithReveals = this.applyStartingReveals(ruler, effects.startingRulerReveals);

    this.upgradesService.resetRun();
    localStorage.removeItem(SAVE_KEY);
    this.metaScreenActive.set(false);

    this.state.set({
      day: 1,
      leverage: effects.startingLeverage,
      suspicion: 0,
      delayedRisk: 0,
      favor: effects.startingFavor,
      rulerUnderstanding: Math.min(100, effects.startingRulerUnderstanding),
      ruler: rulerWithReveals,
      actionQueue: [],
      pendingQueue: [],
      executionSummary: [],
      executionSummaryVisible: false,
      totalLeverageEarned: 0,
      runEndState: null
    });
  }

  // ── Persistence ───────────────────────────────────────────────────────────

  spendLeverage(amount: number): void {
    this.state.update(s => ({
      ...s,
      leverage: Math.max(0, s.leverage - amount)
    }));
  }

  getState(): GameState {
    return this.state();
  }

  save(): void {
    const data: SaveData = {
      version: SAVE_VERSION,
      gameState: this.state(),
      upgradeRunState: this.upgradesService.getRunState()
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  }

  loadSave(): void {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as SaveData;
      if (data.version !== SAVE_VERSION) {
        localStorage.removeItem(SAVE_KEY);
        return;
      }
      this.state.set(data.gameState);
      this.upgradesService.restoreRunState(data.upgradeRunState);
    } catch {
      console.warn('[GameStateService] Corrupt save — starting fresh.');
      localStorage.removeItem(SAVE_KEY);
    }
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private getSuspicionTierModifiers(suspicion: number): { passiveTick: number; actionRewardMod: number } {
    if (suspicion >= 81) return { passiveTick: 2.5, actionRewardMod: 0.65 };
    if (suspicion >= 61) return { passiveTick: 2.0, actionRewardMod: 0.75 };
    if (suspicion >= 41) return { passiveTick: 1.5, actionRewardMod: 0.85 };
    if (suspicion >= 26) return { passiveTick: 1.25, actionRewardMod: 0.90 };
    return { passiveTick: 1.0, actionRewardMod: 1.0 };
  }

  private resolveSingleDay(
    s: GameState,
    actionId: string
  ): { next: GameState; summary: DaySummaryEntry[]; runEnded: boolean } {
    const effects = this.upgradesService.activeEffects();
    const summary: DaySummaryEntry[] = [];
    const rulerContext = this.getRulerContext(s.ruler);
    const tierMods = this.getSuspicionTierModifiers(s.suspicion);

    let newLeverage = s.leverage;
    let newSuspicion = s.suspicion;
    let newFavor = s.favor;
    let newRulerUnderstanding = s.rulerUnderstanding;
    let newDelayedRisk = 0;
    let totalLeverageGainedThisDay = 0;

    // Passive leverage
    if (effects.passiveLeveragePerDay > 0) {
      newLeverage += effects.passiveLeveragePerDay;
      totalLeverageGainedThisDay += effects.passiveLeveragePerDay;
    }

    // Passive ruler understanding
    if (effects.passiveRulerUnderstandingPerDay > 0) {
      newRulerUnderstanding = Math.min(
        100,
        newRulerUnderstanding + effects.passiveRulerUnderstandingPerDay
      );
    }

    // Court Gossip probabilistic suspicion
    for (const chance of effects.dailySuspicionChances) {
      if (Math.random() < chance.chance) {
        newSuspicion += chance.amount;
      }
    }

    // Delayed risk from yesterday — reduced by upgrade
    if (s.delayedRisk > 0) {
      const reduction = Math.min(0.9, effects.delayedRiskReduction);
      const mitigatedRisk = Math.round(s.delayedRisk * (1 - reduction));
      const delayedEntries = this.summaryBuilder.buildDelayedRiskResult(mitigatedRisk, s.favor);
      summary.push(...delayedEntries);
      const actualRisk = Math.max(0, mitigatedRisk - s.favor);
      newSuspicion += actualRisk;
      newFavor = Math.max(0, s.favor - mitigatedRisk);
    }

    // Resolve action
    const action = this.actionsLoader.getById(actionId);
    if (action) {
      const canAfford = !action.effect.leverageCost || newLeverage >= action.effect.leverageCost;

      if (canAfford) {
        const e = action.effect;
        const modifiers = s.ruler.categoryModifiers[action.category];
        const riskMod = modifiers.riskModifier;
        const rewardMod = modifiers.rewardModifier;

        let leverageGained = 0;
        let riskIncurred = 0;

        if (e.leverageGain) {
          const categoryBonus = effects.categoryLeverageBonus[action.category] ?? 0;
          const metaBonus = this.metaEffects().globalLeverageBonus;
          leverageGained = Math.round(
            e.leverageGain * rewardMod * tierMods.actionRewardMod * (1 + categoryBonus + metaBonus)
          );
          newLeverage += leverageGained;
          totalLeverageGainedThisDay += leverageGained;
        }

        if (e.immediateRisk) {
          const riskReduction = 1 - effects.globalRiskReduction;
          const scaledRisk = Math.round(e.immediateRisk * riskMod * riskReduction);
          riskIncurred = Math.max(0, scaledRisk - newFavor);
          newSuspicion += riskIncurred;
          newFavor = Math.max(0, newFavor - scaledRisk);
        }

        if (e.delayedRisk) {
          const riskReduction = 1 - effects.globalRiskReduction;
          newDelayedRisk = Math.round(e.delayedRisk * riskMod * riskReduction);
        }

        if (e.favorGain) {
          newFavor += e.favorGain;
        }

        if (e.rulerUnderstandingGain) {
          const understandingBonus = 1 + effects.rulerUnderstandingBonus;
          newRulerUnderstanding = Math.min(
            100,
            newRulerUnderstanding + Math.round(e.rulerUnderstandingGain * understandingBonus)
          );
        }

        if (e.suspicionReduction) {
          newSuspicion = Math.max(0, newSuspicion - e.suspicionReduction);
        }

        if (e.suspicionReductionPercent) {
          const totalPct = e.suspicionReductionPercent + effects.shiftBlamePercentBonus;
          const pctAmount = Math.floor(newSuspicion * totalPct);
          const reduction = Math.max(3, pctAmount);
          newSuspicion = Math.max(0, newSuspicion - reduction);
        }

        if (e.leverageCost) {
          newLeverage = Math.max(0, newLeverage - e.leverageCost);
        }

        summary.push(...this.summaryBuilder.buildActionResult({
          action,
          leverageGained,
          riskIncurred,
          delayedRisk: newDelayedRisk,
          favorGained: e.favorGain ?? 0,
          understandingGained: e.rulerUnderstandingGain ?? 0
        }, rulerContext));

      } else {
        summary.push({
          text: 'Your orders could not be carried out — insufficient leverage. The day passes without action.',
          type: 'warning'
        });
        newSuspicion += 1;
      }
    } else {
      summary.push(...this.summaryBuilder.buildIdleDayResult());
      newSuspicion += 1;
    }

    // Passive suspicion tick — base from tier, scaled by upgrade multiplier and meta reduction
    const metaSuspicionMult = Math.max(0, 1 - this.metaEffects().passiveSuspicionReduction);
    newSuspicion += tierMods.passiveTick * effects.passiveSuspicionMultiplier * metaSuspicionMult;

    // Ruler reveals
    const updatedRuler = this.checkRulerReveals(s.ruler, newRulerUnderstanding, summary);

    // Suspicion tier change
    const previousTier = this.summaryBuilder.getSuspicionTier(s.suspicion);
    const newTier = this.summaryBuilder.getSuspicionTier(newSuspicion);
    const tierChange = this.summaryBuilder.buildSuspicionTierChange(previousTier, newTier, rulerContext);
    if (tierChange) summary.push(tierChange);

    const newTotalLeverageEarned = s.totalLeverageEarned + totalLeverageGainedThisDay;
    const isForcedPrestige = newSuspicion >= 100;
    let newRunEndState: RunEndState | null = null;

    if (isForcedPrestige) {
      const titleCap = rulerContext.title[0].toUpperCase() + rulerContext.title.slice(1);
      summary.push({
        text: `${titleCap}'s guard surrounds you. There is nowhere left to run.`,
        type: 'warning'
      });
      newRunEndState = {
        type: 'forced',
        daysCompleted: s.day,
        totalLeverageEarned: newTotalLeverageEarned,
        currencyEarned: this.calculatePrestigeCurrency(s.day, newTotalLeverageEarned, true),
        pathOptions: this.getPathOptions()
      };
    }

    const next: GameState = {
      ...s,
      day: s.day + 1,
      leverage: newLeverage,
      suspicion: newSuspicion,
      favor: newFavor,
      delayedRisk: newDelayedRisk,
      rulerUnderstanding: newRulerUnderstanding,
      ruler: updatedRuler,
      totalLeverageEarned: newTotalLeverageEarned,
      runEndState: newRunEndState
    };

    return { next, summary, runEnded: isForcedPrestige };
  }

  private applyStartingReveals(ruler: Ruler, count: number): Ruler {
    if (count <= 0) return ruler;
    let revealed = 0;
    const updatedReveals = ruler.reveals.map(r => {
      if (!r.revealed && revealed < count) {
        revealed++;
        return { ...r, revealed: true };
      }
      return r;
    });
    return { ...ruler, reveals: updatedReveals };
  }

  private getRulerContext(ruler: Ruler): RulerContext {
    const isQueen = ruler.name.startsWith('Queen');
    return {
      title: isQueen ? 'the queen' : 'the king',
      pronoun: isQueen ? 'her' : 'his',
      formalTitle: isQueen ? 'Her Majesty' : 'His Majesty'
    };
  }

  private loadMeta(): PrestigeMeta {
    try {
      const raw = localStorage.getItem(this.META_KEY);
      if (!raw) return this.freshMeta();
      const parsed = JSON.parse(raw) as PrestigeMeta;
      // Migrate saves that predate the metaUpgrades field
      if (!parsed.metaUpgrades) parsed.metaUpgrades = {};
      return parsed;
    } catch {
      return this.freshMeta();
    }
  }

  private saveMeta(): void {
    localStorage.setItem(this.META_KEY, JSON.stringify(this.meta()));
  }

  private freshMeta(): PrestigeMeta {
    return {
      prestigeCount: 0,
      politicalCapital: 0,
      economicInfluence: 0,
      popularSupport: 0,
      forbiddenKnowledge: 0,
      metaUpgrades: {}
    };
  }

  private calculatePrestigeCurrency(days: number, totalLeverage: number, forced: boolean): number {
    const base = Math.floor(Math.sqrt(days / 2)) + Math.floor(Math.sqrt(totalLeverage / 30));
    const multiplier = forced ? 0.5 : 1.0;
    return Math.max(1, Math.floor(base * multiplier));
  }

  private getPathOptions(): PrestigePathOption[] {
    return [
      {
        path: 'political',
        label: 'Political Capital',
        description: 'You dismantled the court\'s power structures, positioning yourself as the true power behind the throne.',
        currencyName: 'Political Capital'
      },
      {
        path: 'economic',
        label: 'Economic Influence',
        description: 'You quietly diverted enough wealth to fund three kingdoms. The ledgers will speak of you in whispers.',
        currencyName: 'Economic Influence'
      },
      {
        path: 'popular',
        label: 'Popular Support',
        description: 'The common people do not know your name, but they feel your influence in their daily lives.',
        currencyName: 'Popular Support'
      },
      {
        path: 'forbidden',
        label: 'Forbidden Knowledge',
        description: 'You have learned things no advisor should know. The price was worth it.',
        currencyName: 'Forbidden Knowledge'
      }
    ];
  }

  private checkRulerReveals(
    ruler: Ruler,
    understanding: number,
    summary: DaySummaryEntry[]
  ): Ruler {
    const thresholds = [25, 50, 75, 100];
    const updatedReveals = ruler.reveals.map((reveal, index) => {
      if (!reveal.revealed && understanding >= thresholds[index]) {
        summary.push(this.summaryBuilder.buildRulerReveal(reveal.hint));
        return { ...reveal, revealed: true };
      }
      return reveal;
    });
    return { ...ruler, reveals: updatedReveals };
  }

  private generateRuler(): Ruler {
    const names = [
      'King Aldric',
      'Queen Maren',
      'King Osbert',
      'King Halvard',
      'Queen Isolde',
      'King Edric',
      'Queen Vessa',
      'King Tomas',
      'Queen Aldeth',
      'King Voryn',
      'Queen Sareth',
      'King Baldur',
      'Queen Mira',
      'King Caelan',
      'Queen Thessaly'
    ];

    const traits: RulerTrait[] = ['paranoid', 'vain', 'ambitious', 'indulgent', 'shrewd'];

    const randomName = names[Math.floor(Math.random() * names.length)];
    const randomTrait = traits[Math.floor(Math.random() * traits.length)];
    const config = RULER_TRAIT_CONFIGS[randomTrait];

    const isQueen = randomName.startsWith('Queen');
    const pronoun = isQueen ? 'she' : 'he';
    const possessive = isQueen ? 'her' : 'his';
    const object = isQueen ? 'her' : 'him';
    const rulerTitle = isQueen ? 'the queen' : 'the king';

    const resolveHint = (hint: string): string =>
      hint
        .replace(/\{rulerName\}/g, randomName)
        .replace(/\{rulerTitle\}/g, rulerTitle)
        .replace(/\{RulerTitle\}/g, rulerTitle[0].toUpperCase() + rulerTitle.slice(1))
        .replace(/\{pronoun\}/g, pronoun)
        .replace(/\{Pronoun\}/g, pronoun[0].toUpperCase() + pronoun.slice(1))
        .replace(/\{possessive\}/g, possessive)
        .replace(/\{Possessive\}/g, possessive[0].toUpperCase() + possessive.slice(1))
        .replace(/\{object\}/g, object)
        .replace(/\{Object\}/g, object[0].toUpperCase() + object.slice(1));

    return {
      name: randomName,
      trait: randomTrait,
      categoryModifiers: config.categoryModifiers,
      reveals: config.reveals.map(r => ({
        ...r,
        hint: resolveHint(r.hint),
        trait: randomTrait,
        revealed: false
      }))
    };
  }
}
