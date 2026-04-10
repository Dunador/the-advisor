import { Component, inject, OnInit } from '@angular/core';
import { GameStateService } from './services/game-state';
import { MetaUpgradesService } from './services/meta-upgrades';
import { ActionPanel } from './components/action-panel/action-panel';
import { UpgradePanel } from './components/upgrade-panel/upgrade-panel';
import { RunEndScreen } from './components/run-end-screen/run-end-screen';
import { QueuePanel } from './components/queue-panel/queue-panel';
import { MetaScreen } from './components/meta-screen/meta-screen';

@Component({
  selector: 'app-root',
  imports: [ActionPanel, UpgradePanel, RunEndScreen, QueuePanel, MetaScreen],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  protected gs = inject(GameStateService);
  private metaUpgradesService = inject(MetaUpgradesService);

  async ngOnInit(): Promise<void> {
    await this.metaUpgradesService.loadUpgrades();
  }
}
