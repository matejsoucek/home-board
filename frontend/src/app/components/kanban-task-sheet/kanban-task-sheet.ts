// Author: xbondao00

import { DatePipe } from '@angular/common';
import { Component, inject, input, linkedSignal, model } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideTrash2, lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { KanbanTask } from '../../models/kanban.model';
import { KanbanBoardStore } from '../../services/kanban-board-store';
import { KanbanAvatar } from '../kanban-avatar/kanban-avatar';

@Component({
  imports: [
    DatePipe,
    NgIcon,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSheetImports,
    HlmTextareaImports,
    KanbanAvatar,
  ],
  providers: [provideIcons({ lucideCheck, lucideTrash2, lucideX })],
  selector: 'app-kanban-task-sheet',
  templateUrl: './kanban-task-sheet.html',
  styleUrl: './kanban-task-sheet.scss',
})
export class KanbanTaskSheet {
  private readonly store = inject(KanbanBoardStore);

  readonly open = model(false);
  readonly task = input<KanbanTask | null>(null);

  protected readonly members = this.store.members;
  protected readonly currentUserId = this.store.currentUserId;

  protected readonly model = linkedSignal({
    source: () => this.task()?.id,
    computation: () => ({
      title: this.task()?.title ?? '',
      description: this.task()?.description ?? '',
      assigneeIds: this.task()?.assignees.map((user) => user.id) ?? [],
    }),
  });

  protected setTitle(title: string): void {
    this.model.update((model) => ({ ...model, title }));
  }

  protected setDescription(description: string): void {
    this.model.update((model) => ({ ...model, description }));
  }

  protected isAssigned(userId: string): boolean {
    return this.model().assigneeIds.includes(userId);
  }

  protected toggleAssignee(userId: string): void {
    this.model.update((model) => ({
      ...model,
      assigneeIds: model.assigneeIds.includes(userId)
        ? model.assigneeIds.filter((id) => id !== userId)
        : [...model.assigneeIds, userId],
    }));
    this.save();
  }

  protected saveTitle(input: HTMLInputElement): void {
    const task = this.task();
    if (task && !input.value.trim()) {
      input.value = task.title;
      this.setTitle(task.title);
    }
    this.save();
  }

  protected save(): void {
    const task = this.task();
    const model = this.model();
    const title = model.title.trim();
    if (!task || !title) return;

    void this.store.updateTask(task.id, {
      title,
      description: model.description.trim() || null,
      assigneeIds: model.assigneeIds,
    });
  }

  protected close(): void {
    this.save();
    this.open.set(false);
  }

  protected async onDelete(): Promise<void> {
    const task = this.task();
    if (!task) return;

    this.open.set(false);
    await this.store.archiveTask(task.id);
  }
}
