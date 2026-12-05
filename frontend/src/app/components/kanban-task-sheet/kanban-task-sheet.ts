// Author: xbondao00

import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, model, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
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

interface KanbanTaskFormModel {
  title: string;
  description: string;
  assigneeIds: string[];
}

type FormKey = keyof KanbanTaskFormModel;

@Component({
  imports: [
    DatePipe,
    FormField,
    FormRoot,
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
  protected readonly saving = signal(false);

  protected readonly isEdit = computed(() => this.task() !== null);

  private readonly initialModel = computed<KanbanTaskFormModel>(() => {
    const task = this.task();
    this.open();

    return {
      title: task?.title ?? '',
      description: task?.description ?? '',
      assigneeIds: task?.assignees.map((user) => user.id) ?? [],
    };
  });

  protected readonly model = linkedSignal(() => this.initialModel());

  protected readonly taskForm = form(this.model, (schema) => {
    required(schema.title);
    maxLength(schema.title, 150);
    maxLength(schema.description, 2000);
  });

  readonly isDirty = computed(() =>
    (Object.keys(this.model()) as FormKey[]).some((key) => this.isChanged(key)),
  );

  protected readonly canSave = computed(
    () => this.isDirty() && this.model().title.trim() !== '' && this.taskForm().valid(),
  );

  protected readonly warning = linkedSignal(() => {
    this.open();
    this.task();
    return false;
  });

  protected readonly showWarning = computed(() => this.warning() && this.isDirty());

  protected readonly nudging = signal(false);

  protected isChanged(key: FormKey): boolean {
    return normalize(this.model(), key) !== normalize(this.initialModel(), key);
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
  }

  requestClose(): void {
    if (this.isDirty()) {
      this.nudge();
      return;
    }
    this.open.set(false);
  }

  nudge(): void {
    this.warning.set(true);
    this.nudging.set(false);
    requestAnimationFrame(() => this.nudging.set(true));
  }

  protected discard(): void {
    this.model.set(this.initialModel());
    this.open.set(false);
  }

  protected onNudgeEnd(event: AnimationEvent): void {
    if (event.target === event.currentTarget) this.nudging.set(false);
  }

  protected onEscape(event: Event): void {
    event.preventDefault();
    this.requestClose();
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.canSave() || this.saving()) return;

    const model = this.model();
    const draft = {
      title: model.title.trim(),
      description: model.description.trim() || null,
      assigneeIds: model.assigneeIds,
    };
    const task = this.task();

    this.saving.set(true);
    try {
      const saved = task
        ? await this.store.updateTask(task.id, draft)
        : await this.store.createTask(draft);
      if (saved) this.open.set(false);
    } finally {
      this.saving.set(false);
    }
  }

  protected async onDelete(): Promise<void> {
    const task = this.task();
    if (!task) return;

    this.open.set(false);
    await this.store.archiveTask(task.id);
  }
}

function normalize(model: KanbanTaskFormModel, key: FormKey): string {
  const value = model[key];
  return Array.isArray(value) ? [...value].sort().join(',') : value.trim();
}
