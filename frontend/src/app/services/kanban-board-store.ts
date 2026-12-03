// Author: xbondao00

import { computed, inject, Service, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { KanbanTask, KanbanTaskDraft } from '../models/kanban.model';
import { AuthService } from './auth-service';
import { KanbanApiService } from './kanban-api-service';

@Service()
export class KanbanBoardStore {
  private api = inject(KanbanApiService);
  private auth = inject(AuthService);

  readonly tasks = signal<KanbanTask[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);

  readonly currentUserId = computed(() =>
    this.auth.isUserLoggedIn() ? this.auth.user().id : null,
  );

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      this.tasks.set(await firstValueFrom(this.api.getTasks()));
    } catch {
      this.error.set('Úkoly se nepodařilo načíst.');
    } finally {
      this.loading.set(false);
    }
  }

  async createTask(draft: KanbanTaskDraft): Promise<boolean> {
    const createdById = this.currentUserId();
    if (!createdById) return false;

    this.actionError.set(null);

    try {
      const task = await firstValueFrom(this.api.createTask({ ...draft, createdById }));
      this.tasks.update((tasks) => [...tasks, task]);
      return true;
    } catch {
      this.actionError.set('Úkol se nepodařilo vytvořit.');
      return false;
    }
  }

  async updateTask(taskId: string, draft: KanbanTaskDraft): Promise<boolean> {
    this.actionError.set(null);

    try {
      const updated = await firstValueFrom(this.api.updateTask(taskId, draft));
      this.tasks.update((tasks) => tasks.map((task) => (task.id === updated.id ? updated : task)));
      return true;
    } catch {
      this.actionError.set('Úkol se nepodařilo upravit.');
      return false;
    }
  }

  async deleteTask(taskId: string): Promise<boolean> {
    const snapshot = this.tasks();
    this.actionError.set(null);
    this.tasks.set(snapshot.filter((task) => task.id !== taskId));

    try {
      await firstValueFrom(this.api.deleteTask(taskId));
      return true;
    } catch {
      this.tasks.set(snapshot);
      this.actionError.set('Úkol se nepodařilo smazat.');
      return false;
    }
  }

  findTask(taskId: string): KanbanTask | null {
    return this.tasks().find((task) => task.id === taskId) ?? null;
  }
}
