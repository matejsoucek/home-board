// Author: xbondao00

import { Component, computed, inject, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArchive, lucideArrowLeft, lucidePlus } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { KanbanTaskCard } from '../../components/kanban-task-card/kanban-task-card';
import { KanbanTaskSheet } from '../../components/kanban-task-sheet/kanban-task-sheet';
import { KanbanBoardStore } from '../../services/kanban-board-store';

@Component({
  imports: [NgIcon, HlmButtonImports, KanbanTaskCard, KanbanTaskSheet],
  providers: [KanbanBoardStore, provideIcons({ lucideArchive, lucideArrowLeft, lucidePlus })],
  selector: 'app-kanban-page',
  styleUrl: './kanban-page.scss',
  templateUrl: './kanban-page.html',
})
export class KanbanPage {
  protected readonly store = inject(KanbanBoardStore);

  protected readonly isSheetOpen = signal(false);
  protected readonly editingTaskId = signal<string | null>(null);

  protected readonly editingTask = computed(() => {
    const taskId = this.editingTaskId();
    return this.store.tasks().find((task) => task.id === taskId) ?? null;
  });

  protected readonly shownTasks = computed(() =>
    this.store.archiveOpen() ? this.store.archived() : this.store.tasks(),
  );

  protected toggleArchive(): void {
    this.isSheetOpen.set(false);
    this.store.archiveOpen.update((open) => !open);
  }

  protected async openNewTask(): Promise<void> {
    this.store.archiveOpen.set(false);
    const task = await this.store.createTask({
      title: 'Nový úkol',
      description: null,
      assigneeIds: [],
    });
    if (task) this.openTask(task.id);
  }

  protected openTask(taskId: string): void {
    this.editingTaskId.set(taskId);
    this.isSheetOpen.set(true);
  }

  protected onTaskCompleted(taskId: string): void {
    if (this.editingTaskId() === taskId) this.isSheetOpen.set(false);
    void this.store.archiveTask(taskId);
  }

  protected onTaskRestored(taskId: string): void {
    void this.store.restoreTask(taskId);
  }
}
