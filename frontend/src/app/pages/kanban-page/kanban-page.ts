// Author: xbondao00

import { Component, computed, inject, signal, viewChild } from '@angular/core';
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
  private readonly sheet = viewChild(KanbanTaskSheet);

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
    if (this.blockedByUnsavedChanges()) return;
    this.isSheetOpen.set(false);
    this.store.archiveOpen.update((open) => !open);
  }

  protected openNewTask(): void {
    if (this.blockedByUnsavedChanges()) return;
    this.store.archiveOpen.set(false);
    this.editingTaskId.set(null);
    this.isSheetOpen.set(true);
  }

  protected openTask(taskId: string): void {
    if (this.blockedByUnsavedChanges()) return;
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

  private blockedByUnsavedChanges(): boolean {
    const sheet = this.sheet();
    if (!this.isSheetOpen() || !sheet?.isDirty()) return false;

    sheet.nudge();
    return true;
  }
}
