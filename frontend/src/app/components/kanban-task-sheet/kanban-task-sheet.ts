// Author: xbondao00

import { DatePipe } from '@angular/common';
import { Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideTrash2, lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { KanbanTask, KanbanTaskDraft, KanbanUser } from '../../models/kanban.model';
import { KanbanAvatar } from '../kanban-avatar/kanban-avatar';
import { KanbanCardPreviewState, KanbanCardTask } from '../kanban-task-card/kanban-task-card';

export const DRAFT_TASK_ID = 'draft';

export interface KanbanTaskPreview {
  state: KanbanCardPreviewState;
  task: KanbanCardTask;
}

interface KanbanTaskFormModel {
  title: string;
  description: string;
  assigneeIds: string[];
}

type FormKey = keyof KanbanTaskFormModel;

const IGNORED_OUTSIDE_TARGETS =
  'button, a, input, select, textarea, label, [role="button"], app-kanban-task-card';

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
  host: {
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class KanbanTaskSheet {
  readonly open = input(false);
  readonly task = input<KanbanTask | null>(null);
  readonly members = input<KanbanUser[]>([]);
  readonly currentUserId = input<string | null>(null);
  readonly saving = input(false);

  readonly saved = output<KanbanTaskDraft>();
  readonly deleted = output<void>();
  readonly closed = output<void>();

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

  readonly preview = computed<KanbanTaskPreview | null>(() => {
    if (!this.open()) return null;

    const model = this.model();
    const task = this.task();

    return {
      state: !task ? 'new' : this.isDirty() ? 'dirty' : 'editing',
      task: {
        id: task?.id ?? DRAFT_TASK_ID,
        title: model.title.trim(),
        description: model.description.trim() || null,
        assignees: this.members().filter((member) => model.assigneeIds.includes(member.id)),
      },
    };
  });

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
    this.closed.emit();
  }

  nudge(): void {
    this.warning.set(true);
    this.nudging.set(false);
    requestAnimationFrame(() => this.nudging.set(true));
  }

  protected discard(): void {
    this.model.set(this.initialModel());
    this.closed.emit();
  }

  protected onNudgeEnd(event: AnimationEvent): void {
    if (event.target === event.currentTarget) this.nudging.set(false);
  }

  protected onEscape(event: Event): void {
    if (event.defaultPrevented) return;

    event.preventDefault();
    this.requestClose();
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (!this.open()) return;

    const target = event.target as HTMLElement | null;
    if (!target?.isConnected || target.closest('.cdk-overlay-container')) return;

    if (this.isDirty()) {
      this.nudge();
      return;
    }

    if (!target.closest(IGNORED_OUTSIDE_TARGETS)) this.closed.emit();
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (!this.canSave() || this.saving()) return;

    const model = this.model();
    this.saved.emit({
      title: model.title.trim(),
      description: model.description.trim() || null,
      assigneeIds: model.assigneeIds,
    });
  }
}

function normalize(model: KanbanTaskFormModel, key: FormKey): string {
  const value = model[key];
  return Array.isArray(value) ? [...value].sort().join(',') : value.trim();
}
