import { ApplicationConfig, provideAppInitializer, inject } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { UpgradesService } from './services/upgrades';
import { ActionsLoaderService } from './services/actions-loader';
import { GameStateService } from './services/game-state';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(),
    provideAppInitializer(async () => {
      const upgradesService = inject(UpgradesService);
      const actionsLoader = inject(ActionsLoaderService);
      const gameState = inject(GameStateService);
      await Promise.all([
        upgradesService.loadUpgrades(),
        actionsLoader.loadActions()
      ]);
      gameState.loadSave();
    })
  ]
};
