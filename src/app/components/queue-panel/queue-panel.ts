import { Component, inject } from '@angular/core';
import { GameStateService } from '../../services/game-state';
import { ActionsLoaderService } from '../../services/actions-loader';

@Component({
  selector: 'app-queue-panel',
  imports: [],
  templateUrl: './queue-panel.html',
  styleUrl: './queue-panel.scss'
})
export class QueuePanel {
  protected gs = inject(GameStateService);
  private loader = inject(ActionsLoaderService);

  get slots(): (string | null)[] {
    const q = this.gs.actionQueue();
    return Array.from({ length: 5 }, (_, i) => q[i] ?? null);
  }

  getActionName(actionId: string): string {
    return this.loader.getById(actionId)?.name ?? actionId;
  }

  remove(index: number): void {
    this.gs.removeFromQueue(index);
  }

  moveUp(index: number): void {
    if (index > 0) this.gs.moveInQueue(index, index - 1);
  }

  moveDown(index: number): void {
    if (index < this.gs.actionQueue().length - 1) {
      this.gs.moveInQueue(index, index + 1);
    }
  }

  execute(): void {
    this.gs.executeQueue();
  }

  continueQueue(): void {
    this.gs.continueQueue();
  }
}
