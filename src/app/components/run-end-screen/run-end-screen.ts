import { Component, inject, computed } from '@angular/core';
import { GameStateService } from '../../services/game-state';
import { PrestigePath } from '../../models/prestige-meta';
import { RunEndState } from '../../models/game-state';

@Component({
  selector: 'app-run-end-screen',
  imports: [],
  templateUrl: './run-end-screen.html',
  styleUrl: './run-end-screen.scss'
})
export class RunEndScreen {
  protected gs = inject(GameStateService);

  selectedPath: PrestigePath | null = null;
  summaryVisible = false;

  protected endState = computed((): RunEndState => this.gs.runEndState()!);

  protected forcedNarrative = computed(() => {
    const title = this.gs.rulerTitle();
    const cap = title[0].toUpperCase() + title.slice(1);
    return `${cap}'s guard surrounds you. Your schemes unraveled faster than you could contain them. Another court awaits. Another name. The knowledge, at least, remains.`;
  });

  selectPath(path: PrestigePath): void {
    this.selectedPath = path;
  }

  confirm(): void {
    if (!this.selectedPath) return;
    this.gs.confirmPrestige(this.selectedPath);
    this.selectedPath = null;
  }

  toggleSummary(): void {
    this.summaryVisible = !this.summaryVisible;
  }
}
