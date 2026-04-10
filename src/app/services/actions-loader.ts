import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Action } from '../models/action';

interface ActionManifest {
  files: string[];
}

interface ActionFile {
  actions: Action[];
}

@Injectable({
  providedIn: 'root'
})
export class ActionsLoaderService {

  private http = inject(HttpClient);
  private basePath = 'data/actions';

  private definitions = signal<Action[]>([]);
  readonly loaded = signal(false);

  async loadActions(): Promise<void> {
    try {
      const manifest = await firstValueFrom(
        this.http.get<ActionManifest>(`${this.basePath}/index.json`)
      );

      const fileLoads = manifest.files.map(filename =>
        firstValueFrom(
          this.http.get<ActionFile>(`${this.basePath}/${filename}`)
        )
      );

      const results = await Promise.all(fileLoads);
      const allActions = results.flatMap(r => r.actions);
      this.definitions.set(allActions);
      this.loaded.set(true);
    } catch (error) {
      console.error('Failed to load actions:', error);
    }
  }

  getAll(): Action[] {
    return this.definitions();
  }

  getById(id: string): Action | undefined {
    return this.definitions().find(a => a.id === id);
  }
}
