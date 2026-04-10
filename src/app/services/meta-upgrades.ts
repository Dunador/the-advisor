import { Injectable, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import {
  MetaUpgradeDefinition,
  MetaUpgradeCost,
  AggregatedMetaEffects,
  MetaUpgradeFile,
  MetaUpgradeManifest
} from '../models/meta-upgrade';
import { PrestigeMeta } from '../models/prestige-meta';

@Injectable({
  providedIn: 'root'
})
export class MetaUpgradesService {

  private http = inject(HttpClient);
  private basePath = 'data/meta-upgrades';

  private definitions = signal<MetaUpgradeDefinition[]>([]);
  readonly loaded = signal(false);

  async loadUpgrades(): Promise<void> {
    try {
      const manifest = await firstValueFrom(
        this.http.get<MetaUpgradeManifest>(`${this.basePath}/index.json`)
      );
      const fileLoads = manifest.files.map(f =>
        firstValueFrom(this.http.get<MetaUpgradeFile>(`${this.basePath}/${f}`))
      );
      const results = await Promise.all(fileLoads);
      this.definitions.set(results.flatMap(r => r.upgrades));
      this.loaded.set(true);
    } catch (error) {
      console.error('Failed to load meta upgrades:', error);
    }
  }

  getDefinition(id: string): MetaUpgradeDefinition | undefined {
    return this.definitions().find(d => d.id === id);
  }

  getDefinitions(): MetaUpgradeDefinition[] {
    return this.definitions();
  }

  getVisibleUpgrades(purchased: Record<string, number>): MetaUpgradeDefinition[] {
    return this.definitions().filter(def => {
      const currentLevel = purchased[def.id] ?? 0;
      if (currentLevel >= def.maxLevels) return false;
      return def.requires.every(req => (purchased[req] ?? 0) > 0);
    });
  }

  canAfford(id: string, meta: PrestigeMeta): boolean {
    const def = this.getDefinition(id);
    if (!def) return false;
    const currentLevel = meta.metaUpgrades[id] ?? 0;
    if (currentLevel >= def.maxLevels) return false;
    return (
      meta.politicalCapital >= def.cost.political &&
      meta.economicInfluence >= def.cost.economic &&
      meta.popularSupport >= def.cost.popular &&
      meta.forbiddenKnowledge >= def.cost.forbidden
    );
  }

  purchase(id: string, meta: PrestigeMeta): PrestigeMeta {
    const def = this.getDefinition(id);
    if (!def || !this.canAfford(id, meta)) return meta;

    return {
      ...meta,
      politicalCapital: meta.politicalCapital - def.cost.political,
      economicInfluence: meta.economicInfluence - def.cost.economic,
      popularSupport: meta.popularSupport - def.cost.popular,
      forbiddenKnowledge: meta.forbiddenKnowledge - def.cost.forbidden,
      metaUpgrades: {
        ...meta.metaUpgrades,
        [id]: (meta.metaUpgrades[id] ?? 0) + 1
      }
    };
  }

  activeEffects(purchased: Record<string, number> | undefined | null): AggregatedMetaEffects {
    const result: AggregatedMetaEffects = {
      startingLeverage: 0,
      startingFavor: 0,
      startingRulerUnderstanding: 0,
      startingRulerReveals: 0,
      upgradeCostReduction: 0,
      queueSizeBonus: 0,
      globalLeverageBonus: 0,
      passiveSuspicionReduction: 0
    };

    for (const [id, level] of Object.entries(purchased ?? {})) {
      if (level <= 0) continue;
      const def = this.getDefinition(id);
      if (!def) continue;
      const e = def.effects;

      if (e.startingLeverage)          result.startingLeverage          += e.startingLeverage          * level;
      if (e.startingFavor)             result.startingFavor             += e.startingFavor             * level;
      if (e.startingRulerUnderstanding) result.startingRulerUnderstanding += e.startingRulerUnderstanding * level;
      if (e.startingRulerReveals)      result.startingRulerReveals      += e.startingRulerReveals      * level;
      if (e.upgradeCostReduction)      result.upgradeCostReduction      += e.upgradeCostReduction      * level;
      if (e.queueSizeBonus)            result.queueSizeBonus            += e.queueSizeBonus            * level;
      if (e.globalLeverageBonus)       result.globalLeverageBonus       += e.globalLeverageBonus       * level;
      if (e.passiveSuspicionReduction) result.passiveSuspicionReduction += e.passiveSuspicionReduction * level;
    }

    // Cap reductions at 75% to prevent degenerate values
    result.upgradeCostReduction      = Math.min(result.upgradeCostReduction,      0.75);
    result.passiveSuspicionReduction = Math.min(result.passiveSuspicionReduction, 0.75);

    return result;
  }

  getCostDisplay(cost: MetaUpgradeCost): { label: string; amount: number }[] {
    const entries: { label: string; amount: number }[] = [];
    if (cost.political > 0) entries.push({ label: 'Political',  amount: cost.political });
    if (cost.economic  > 0) entries.push({ label: 'Economic',   amount: cost.economic  });
    if (cost.popular   > 0) entries.push({ label: 'Popular',    amount: cost.popular   });
    if (cost.forbidden > 0) entries.push({ label: 'Forbidden',  amount: cost.forbidden });
    return entries;
  }
}
