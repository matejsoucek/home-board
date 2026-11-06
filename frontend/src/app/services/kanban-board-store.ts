// Author: xbondao00

import { computed, inject, Service, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  KanbanAssigneeFilter,
  KanbanColumn,
  KanbanDeadlineState,
  KanbanTask,
  KanbanTaskDraft,
  KanbanUser,
} from '../models/kanban.model';
import { AuthService } from './auth-service';
import { KanbanApiService } from './kanban-api-service';

const DAY_MS = 24 * 60 * 60 * 1000;

interface KanbanBoardStats {
  open: number;
  overdue: number;
  mine: number;
}

@Service()
export class KanbanBoardStore {
  private api = inject(KanbanApiService);
  private auth = inject(AuthService);

  readonly columns = signal<KanbanColumn[]>([]);
  readonly archived = signal<KanbanTask[]>([]);
  readonly members = signal<KanbanUser[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);
  readonly assigneeFilter = signal<KanbanAssigneeFilter>('all');
  readonly now = signal(Date.now());

  readonly currentUserId = computed(() =>
    this.auth.isUserLoggedIn() ? this.auth.user().id : null,
  );

  readonly doneColumnId = computed(
    () => this.columns().find((column) => column.isDone)?.id ?? null,
  );

  readonly isFiltered = computed(() => this.assigneeFilter() !== 'all');

  readonly visibleColumns = computed<KanbanColumn[]>(() => {
    const filter = this.assigneeFilter();
    if (filter === 'all') return this.columns();

    return this.columns().map((column) => ({
      ...column,
      tasks: column.tasks.filter((task) => this.matchesFilter(task, filter)),
    }));
  });

  readonly stats = computed<KanbanBoardStats>(() => {
    const doneColumnId = this.doneColumnId();
    const userId = this.currentUserId();
    const openTasks = this.columns()
      .filter((column) => column.id !== doneColumnId)
      .flatMap((column) => column.tasks);

    return {
      open: openTasks.length,
      overdue: openTasks.filter((task) => this.deadlineState(task) === 'overdue').length,
      mine: openTasks.filter((task) => task.assignees.some((user) => user.id === userId)).length,
    };
  });

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const [columns, members, archived] = await Promise.all([
        firstValueFrom(this.api.getBoard()),
        firstValueFrom(this.api.getMembers()),
        firstValueFrom(this.api.getArchive()),
      ]);

      this.columns.set(columns);
      this.members.set(members);
      this.archived.set(archived);
      this.now.set(Date.now());
    } catch {
      this.error.set('Nástěnku úkolů se nepodařilo načíst.');
    } finally {
      this.loading.set(false);
    }
  }

  async tick(): Promise<void> {
    this.now.set(Date.now());
    const expired = this.columns().some((column) =>
      column.tasks.some((task) => {
        const at = this.autoArchiveAt(task);
        return at !== null && at <= this.now();
      }),
    );
    if (expired && !this.loading()) await this.load();
  }

  autoArchiveAt(task: KanbanTask): number | null {
    const column = this.columns().find((item) => item.id === task.columnId);
    if (!column?.isDone || !column.autoArchiveAfterMinutes || !task.completedAt) return null;
    return new Date(task.completedAt).getTime() + column.autoArchiveAfterMinutes * 60_000;
  }

  async archiveTask(taskId: string): Promise<boolean> {
    const snapshot = this.columns();
    const task = this.findTask(taskId);
    if (!task) return false;

    this.actionError.set(null);
    this.removeTask(taskId);

    try {
      const archived = await firstValueFrom(this.api.archiveTask(taskId, true));
      this.archived.update((items) => [archived, ...items]);
      return true;
    } catch {
      this.columns.set(snapshot);
      this.actionError.set('Úkol se nepodařilo archivovat.');
      return false;
    }
  }

  async restoreTask(taskId: string): Promise<boolean> {
    this.actionError.set(null);

    try {
      const task = await firstValueFrom(this.api.archiveTask(taskId, false));
      this.archived.update((items) => items.filter((item) => item.id !== taskId));
      this.appendTask(task);
      return true;
    } catch {
      this.actionError.set('Úkol se nepodařilo obnovit.');
      return false;
    }
  }

  async deleteArchivedTask(taskId: string): Promise<boolean> {
    this.actionError.set(null);

    try {
      await firstValueFrom(this.api.deleteTask(taskId));
      this.archived.update((items) => items.filter((item) => item.id !== taskId));
      return true;
    } catch {
      this.actionError.set('Úkol se nepodařilo smazat.');
      return false;
    }
  }

  async archiveColumn(columnId: string): Promise<void> {
    const snapshot = this.columns();
    const column = snapshot.find((item) => item.id === columnId);
    if (!column || column.tasks.length === 0) return;

    const archivedAt = new Date().toISOString();
    this.actionError.set(null);
    this.columns.update((columns) =>
      columns.map((item) => (item.id === columnId ? { ...item, tasks: [] } : item)),
    );
    this.archived.update((items) => [
      ...column.tasks.map((task) => ({ ...task, isArchived: true, archivedAt })),
      ...items,
    ]);

    try {
      await firstValueFrom(this.api.archiveColumnTasks(columnId));
    } catch {
      this.columns.set(snapshot);
      this.archived.update((items) => items.filter((item) => item.archivedAt !== archivedAt));
      this.actionError.set('Úkoly se nepodařilo archivovat.');
    }
  }

  async setAutoArchive(columnId: string, minutes: number | null): Promise<void> {
    const snapshot = this.columns();
    this.actionError.set(null);
    this.columns.update((columns) =>
      columns.map((column) =>
        column.id === columnId ? { ...column, autoArchiveAfterMinutes: minutes } : column,
      ),
    );

    try {
      await firstValueFrom(this.api.setAutoArchive(columnId, minutes));
      await this.tick();
    } catch {
      this.columns.set(snapshot);
      this.actionError.set('Automatickou archivaci se nepodařilo nastavit.');
    }
  }

  isDone(task: KanbanTask): boolean {
    return task.columnId === this.doneColumnId();
  }

  deadlineState(task: KanbanTask): KanbanDeadlineState | null {
    if (!task.deadline) return null;

    const deadline = new Date(task.deadline);
    const now = new Date(this.now());
    if (deadline.getTime() < now.getTime()) return 'overdue';

    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const deadlineDay = new Date(
      deadline.getFullYear(),
      deadline.getMonth(),
      deadline.getDate(),
    ).getTime();

    if (deadlineDay === startOfToday) return 'today';
    if (deadlineDay - startOfToday <= 3 * DAY_MS) return 'soon';
    return 'later';
  }

  columnWeight(column: KanbanColumn): number {
    return column.tasks.reduce((sum, task) => sum + task.weight, 0);
  }

  async createTask(columnId: string, draft: KanbanTaskDraft): Promise<boolean> {
    const createdById = this.currentUserId();
    if (!createdById) return false;

    this.actionError.set(null);

    try {
      const task = await firstValueFrom(this.api.createTask({ ...draft, columnId, createdById }));
      this.appendTask(task);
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
      this.replaceTask(updated);
      return true;
    } catch {
      this.actionError.set('Úkol se nepodařilo upravit.');
      return false;
    }
  }

  async deleteTask(taskId: string): Promise<boolean> {
    this.actionError.set(null);

    try {
      await firstValueFrom(this.api.deleteTask(taskId));
      this.removeTask(taskId);
      return true;
    } catch {
      this.actionError.set('Úkol se nepodařilo smazat.');
      return false;
    }
  }

  async moveTask(taskId: string, columnId: string, position: number): Promise<void> {
    const snapshot = this.columns();
    const task = this.findTask(taskId);
    if (!task) return;
    if (task.columnId === columnId && task.position === position) return;

    this.actionError.set(null);
    this.columns.set(this.applyMove(snapshot, task, columnId, position));

    try {
      const moved = await firstValueFrom(this.api.moveTask(taskId, { columnId, position }));
      this.replaceTask({ ...moved, position: this.findTask(taskId)?.position ?? moved.position });
    } catch {
      this.columns.set(snapshot);
      this.actionError.set('Úkol se nepodařilo přesunout.');
    }
  }

  async completeTask(taskId: string): Promise<void> {
    const doneColumn = this.columns().find((column) => column.isDone);
    if (!doneColumn) return;

    await this.moveTask(taskId, doneColumn.id, doneColumn.tasks.length);
  }

  async addColumn(name: string, position: number): Promise<string | null> {
    this.actionError.set(null);

    try {
      const column = await firstValueFrom(this.api.createColumn(name.trim(), position));
      this.columns.update((columns) => {
        const next = [...columns];
        next.splice(column.position, 0, column);
        return next.map((item, position) => ({ ...item, position }));
      });
      return column.id;
    } catch {
      this.actionError.set('Sloupec se nepodařilo přidat.');
      return null;
    }
  }

  async markColumnDone(columnId: string, isDone: boolean): Promise<void> {
    const snapshot = this.columns();
    this.actionError.set(null);
    this.columns.update((columns) =>
      columns.map((column) => ({ ...column, isDone: isDone && column.id === columnId })),
    );

    try {
      await firstValueFrom(this.api.markColumnDone(columnId, isDone));
      this.columns.set(await firstValueFrom(this.api.getBoard()));
    } catch {
      this.columns.set(snapshot);
      this.actionError.set('Sloupec se nepodařilo označit.');
    }
  }

  async renameColumn(columnId: string, name: string): Promise<boolean> {
    const trimmed = name.trim();
    const snapshot = this.columns();
    this.actionError.set(null);
    this.columns.update((columns) =>
      columns.map((column) => (column.id === columnId ? { ...column, name: trimmed } : column)),
    );

    try {
      await firstValueFrom(this.api.renameColumn(columnId, trimmed));
      return true;
    } catch {
      this.columns.set(snapshot);
      this.actionError.set('Sloupec se nepodařilo přejmenovat.');
      return false;
    }
  }

  async shiftColumn(columnId: string, offset: number): Promise<void> {
    const snapshot = this.columns();
    const index = snapshot.findIndex((column) => column.id === columnId);
    const target = index + offset;
    if (index < 0 || target < 0 || target >= snapshot.length) return;

    const reordered = [...snapshot];
    const [column] = reordered.splice(index, 1);
    reordered.splice(target, 0, column);

    this.actionError.set(null);
    this.columns.set(reordered.map((item, position) => ({ ...item, position })));

    try {
      await firstValueFrom(this.api.moveColumn(columnId, target));
    } catch {
      this.columns.set(snapshot);
      this.actionError.set('Sloupec se nepodařilo přesunout.');
    }
  }

  async deleteColumn(columnId: string, moveTasksTo: string | null): Promise<boolean> {
    this.actionError.set(null);

    try {
      await firstValueFrom(this.api.deleteColumn(columnId, moveTasksTo));
      this.columns.set(await firstValueFrom(this.api.getBoard()));
      return true;
    } catch {
      this.actionError.set('Sloupec se nepodařilo smazat.');
      return false;
    }
  }

  findTask(taskId: string): KanbanTask | null {
    for (const column of this.columns()) {
      const task = column.tasks.find((item) => item.id === taskId);
      if (task) return task;
    }
    return null;
  }

  private matchesFilter(task: KanbanTask, filter: KanbanAssigneeFilter): boolean {
    if (filter === 'unassigned') return task.assignees.length === 0;
    if (filter === 'overdue') return !this.isDone(task) && this.deadlineState(task) === 'overdue';

    const userId = filter === 'mine' ? this.currentUserId() : filter;
    return task.assignees.some((user) => user.id === userId);
  }

  private appendTask(task: KanbanTask): void {
    this.columns.update((columns) =>
      columns.map((column) =>
        column.id === task.columnId ? { ...column, tasks: [...column.tasks, task] } : column,
      ),
    );
  }

  private removeTask(taskId: string): void {
    this.columns.update((columns) =>
      columns.map((column) => ({
        ...column,
        tasks: this.withPositions(column.tasks.filter((task) => task.id !== taskId)),
      })),
    );
  }

  private replaceTask(updated: KanbanTask): void {
    this.columns.update((columns) =>
      columns.map((column) => ({
        ...column,
        tasks: column.tasks.map((task) => (task.id === updated.id ? updated : task)),
      })),
    );
  }

  private applyMove(
    columns: KanbanColumn[],
    task: KanbanTask,
    columnId: string,
    position: number,
  ): KanbanColumn[] {
    const moved = { ...task, columnId };

    return columns.map((column) => {
      const tasks = column.tasks.filter((item) => item.id !== task.id);
      if (column.id === columnId) {
        tasks.splice(Math.min(position, tasks.length), 0, moved);
      }
      return { ...column, tasks: this.withPositions(tasks) };
    });
  }

  private withPositions(tasks: KanbanTask[]): KanbanTask[] {
    return tasks.map((task, position) =>
      task.position === position ? task : { ...task, position },
    );
  }
}
