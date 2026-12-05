// Author: xbondao00

import { httpResource } from '@angular/common/http';
import { computed, inject, Service, signal, WritableSignal } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { KanbanTask, KanbanTaskDraft, KanbanUser } from '../models/kanban.model';
import { API_URL } from '../tokens/api-url.token';
import { AuthService } from './auth-service';
import { KanbanApiService } from './kanban-api-service';

@Service()
export class KanbanBoardStore {
  private api = inject(KanbanApiService);
  private auth = inject(AuthService);
  private apiUrl = inject(API_URL);

  readonly archiveOpen = signal(false);

  private readonly tasksResource = httpResource<KanbanTask[]>(() => `${this.apiUrl}/kanban/tasks`, {
    defaultValue: [],
  });

  private readonly archiveResource = httpResource<KanbanTask[]>(
    () => (this.archiveOpen() ? `${this.apiUrl}/kanban/tasks?archived=true` : undefined),
    { defaultValue: [] },
  );

  private readonly membersResource = httpResource<KanbanUser[]>(
    () => `${this.apiUrl}/kanban/members`,
    { defaultValue: [] },
  );

  readonly tasks = computed(() =>
    this.tasksResource.hasValue() ? this.tasksResource.value() : [],
  );
  readonly archived = computed(() =>
    this.archiveResource.hasValue() ? this.archiveResource.value() : [],
  );
  readonly members = computed(() =>
    this.membersResource.hasValue() ? this.membersResource.value() : [],
  );
  readonly loading = computed(() =>
    this.archiveOpen()
      ? this.archiveResource.isLoading()
      : this.tasksResource.isLoading() || this.membersResource.isLoading(),
  );
  readonly error = computed(() => {
    const failed = this.archiveOpen()
      ? this.archiveResource.error()
      : this.tasksResource.error() || this.membersResource.error();
    return failed ? 'Úkoly se nepodařilo načíst.' : null;
  });
  readonly actionError = signal<string | null>(null);

  readonly currentUserId = computed(() =>
    this.auth.isUserLoggedIn() ? this.auth.user().id : null,
  );

  reload(): void {
    this.tasksResource.reload();
    this.archiveResource.reload();
    this.membersResource.reload();
  }

  async createTask(draft: KanbanTaskDraft): Promise<boolean> {
    const createdById = this.currentUserId();
    if (!createdById) return false;

    this.actionError.set(null);

    try {
      const task = await firstValueFrom(this.api.createTask({ ...draft, createdById }));
      this.tasksResource.value.update((tasks) => [...tasks, task]);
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
      this.tasksResource.value.update((tasks) =>
        tasks.map((task) => (task.id === updated.id ? updated : task)),
      );
      return true;
    } catch {
      this.actionError.set('Úkol se nepodařilo upravit.');
      return false;
    }
  }

  archiveTask(taskId: string): Promise<boolean> {
    return this.removeTask(
      this.tasksResource.value,
      taskId,
      this.api.archiveTask(taskId),
      'Úkol se nepodařilo přesunout do archivu.',
    );
  }

  async restoreTask(taskId: string): Promise<boolean> {
    const restored = await this.removeTask(
      this.archiveResource.value,
      taskId,
      this.api.restoreTask(taskId),
      'Úkol se nepodařilo obnovit.',
    );
    if (restored) this.tasksResource.reload();
    return restored;
  }

  private async removeTask(
    list: WritableSignal<KanbanTask[]>,
    taskId: string,
    request: Observable<void>,
    errorMessage: string,
  ): Promise<boolean> {
    const snapshot = list();
    this.actionError.set(null);
    list.set(snapshot.filter((task) => task.id !== taskId));

    try {
      await firstValueFrom(request);
      return true;
    } catch {
      list.set(snapshot);
      this.actionError.set(errorMessage);
      return false;
    }
  }
}
