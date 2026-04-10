import { Component, inject, computed } from '@angular/core';
import { GameStateService } from '../../services/game-state';
import { MetaUpgradesService } from '../../services/meta-upgrades';
import { MetaUpgradeDefinition, MetaBranch } from '../../models/meta-upgrade';

type BranchConfig = { id: MetaBranch; label: string; currencyLabel: string };

@Component({
  selector: 'app-meta-screen',
  imports: [],
  templateUrl: './meta-screen.html',
  styleUrl: './meta-screen.scss'
})
export class MetaScreen {
  protected gs = inject(GameStateService);
  protected mus = inject(MetaUpgradesService);

  readonly branches: BranchConfig[] = [
    { id: 'political', label: 'Political Capital',   currencyLabel: 'Political' },
    { id: 'economic',  label: 'Economic Influence',  currencyLabel: 'Economic'  },
    { id: 'popular',   label: 'Popular Support',     currencyLabel: 'Popular'   },
    { id: 'forbidden', label: 'Forbidden Knowledge', currencyLabel: 'Forbidden' },
  ];

  readonly meta = computed(() => this.gs.prestigeMeta());

  readonly visibleUpgrades = computed(() =>
    this.mus.getVisibleUpgrades(this.meta().metaUpgrades)
  );

  getUpgradesForBranch(branch: MetaBranch): MetaUpgradeDefinition[] {
    return this.visibleUpgrades().filter(u => u.branch === branch);
  }

  getCurrentLevel(id: string): number {
    return this.meta().metaUpgrades[id] ?? 0;
  }

  getMaxLevels(id: string): MetaUpgradeDefinition['maxLevels'] {
    return this.mus.getDefinition(id)?.maxLevels ?? 1;
  }

  canAfford(id: string): boolean {
    return this.mus.canAfford(id, this.meta());
  }

  getCostDisplay(id: string): { label: string; amount: number }[] {
    const def = this.mus.getDefinition(id);
    if (!def) return [];
    return this.mus.getCostDisplay(def.cost);
  }

  purchase(id: string): void {
    if (!this.canAfford(id)) return;
    this.gs.purchaseMetaUpgrade(id);
  }

  getCurrencyAmount(branch: MetaBranch): number {
    const m = this.meta();
    switch (branch) {
      case 'political': return m.politicalCapital;
      case 'economic':  return m.economicInfluence;
      case 'popular':   return m.popularSupport;
      case 'forbidden': return m.forbiddenKnowledge;
    }
  }

  readonly purchasedUpgrades = computed(() => {
    const purchased = this.meta().metaUpgrades;
    return Object.entries(purchased)
      .filter(([, level]) => level > 0)
      .map(([id, level]) => ({ def: this.mus.getDefinition(id), level }))
      .filter((e): e is { def: NonNullable<typeof e.def>; level: number } => e.def !== undefined);
  });

  startNewRun(): void {
    this.gs.startNewRun();
  }
}
