import { Component, inject } from '@angular/core';
import { GameStateService } from '../../services/game-state';
import { UpgradesService, UpgradeDefinition } from '../../services/upgrades';
import { GameEngineService } from '../../services/game-engine';

@Component({
  selector: 'app-upgrade-panel',
  imports: [],
  templateUrl: './upgrade-panel.html',
  styleUrl: './upgrade-panel.scss'
})
export class UpgradePanel {
  protected gs = inject(GameStateService);
  protected us = inject(UpgradesService);
  protected engine = inject(GameEngineService);

  pendingUpgrade: UpgradeDefinition | null = null;
  wouldLock: UpgradeDefinition[] = [];

  onUpgradeClick(upgrade: UpgradeDefinition): void {
    if (!this.us.canAfford(this.gs.currentUpgradeCost(), this.gs.leverage())) return;

    const wouldLock = this.us.getWouldLock(upgrade.id, this.engine.visibleUpgrades());
    if (wouldLock.length > 0) {
      this.pendingUpgrade = upgrade;
      this.wouldLock = wouldLock;
    } else {
      this.confirmPurchase(upgrade);
    }
  }

  confirmPurchase(upgrade: UpgradeDefinition): void {
    const cost = this.gs.currentUpgradeCost();
    const result = this.us.purchase(upgrade.id, cost);
    if (result.success) {
      this.gs.spendLeverage(result.leverageCost);
    }
    this.pendingUpgrade = null;
    this.wouldLock = [];
  }

  cancelPurchase(): void {
    this.pendingUpgrade = null;
    this.wouldLock = [];
  }

  getBranchLabel(branch: string): string {
    const map: { [key: string]: string } = {
      underlings: 'Underlings',
      advisor: 'Advisor',
      information: 'Information'
    };
    return map[branch] ?? branch;
  }

  getUpgradesByBranch(branch: string): UpgradeDefinition[] {
    return this.engine.visibleUpgrades().filter(u => u.branch === branch);
  }

  get branches(): string[] {
    const seen = new Set<string>();
    return this.engine.visibleUpgrades()
      .map(u => u.branch)
      .filter(b => {
        if (seen.has(b)) return false;
        seen.add(b);
        return true;
      });
  }

  get canAffordCurrent(): boolean {
    return this.us.canAfford(this.gs.currentUpgradeCost(), this.gs.leverage());
  }
}
