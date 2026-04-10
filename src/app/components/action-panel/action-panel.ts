import { Component, inject } from '@angular/core';
import { GameStateService } from '../../services/game-state';
import { Action, ActionCategory } from '../../models/action';
import { ActionsLoaderService } from '../../services/actions-loader';
import { GameEngineService } from '../../services/game-engine';

type CategoryConfig = {
  id: ActionCategory;
  label: string;
  collapsed: boolean;
};

@Component({
  selector: 'app-action-panel',
  imports: [],
  templateUrl: './action-panel.html',
  styleUrl: './action-panel.scss'
})
export class ActionPanel {
  protected gs = inject(GameStateService);
  protected loader = inject(ActionsLoaderService);
  protected engine = inject(GameEngineService);

  categories: CategoryConfig[] = [
    { id: 'counsel',  label: 'Counsel',  collapsed: false },
    { id: 'maneuver', label: 'Maneuver', collapsed: false },
    { id: 'scheme',   label: 'Scheme',   collapsed: false },
  ];

  getActions(category: ActionCategory): Action[] {
    return this.loader.getAll().filter(action =>
      action.category === category &&
      this.engine.isActionAvailable(action)
    );
  }

  toggleCategory(category: CategoryConfig): void {
    category.collapsed = !category.collapsed;
  }

  addToQueue(actionId: string): void {
    const action = this.loader.getById(actionId);
    if (action?.effect.leverageCost && this.gs.leverage() < action.effect.leverageCost) return;
    this.gs.addToQueue(actionId);
  }

  getCategoryRiskLabel(category: ActionCategory): string {
    const map: Record<ActionCategory, string> = {
      counsel: 'Low Risk',
      maneuver: 'Medium Risk',
      scheme: 'High Risk'
    };
    return map[category];
  }

  triggerPrestige(): void {
    this.gs.triggerVoluntaryPrestige();
  }
}
