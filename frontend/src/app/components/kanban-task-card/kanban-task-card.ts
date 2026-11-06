// Author: xbondao00

import { DatePipe } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArchive,
  lucideCalendarClock,
  lucideCheck,
  lucideCoins,
  lucideTimer,
  lucideUserX,
} from '@ng-icons/lucide';
import { KanbanDeadlineState, KanbanTask } from '../../models/kanban.model';
import { CzkPipe } from '../../pipes/czk.pipe';
import { KanbanAvatar } from '../kanban-avatar/kanban-avatar';
import { KanbanWeight } from '../kanban-weight/kanban-weight';

const MAX_VISIBLE_ASSIGNEES = 3;

export type KanbanCardPreviewState = 'editing' | 'dirty' | 'new';

@Component({
  imports: [DatePipe, CzkPipe, NgIcon, KanbanAvatar, KanbanWeight],
  providers: [
    provideIcons({
      lucideArchive,
      lucideCalendarClock,
      lucideCheck,
      lucideCoins,
      lucideTimer,
      lucideUserX,
    }),
  ],
  selector: 'app-kanban-task-card',
  templateUrl: './kanban-task-card.html',
  styleUrl: './kanban-task-card.scss',
  host: {
    '[attr.data-weight]': 'task().weight',
    '[class.is-done]': 'done()',
    '[attr.data-preview]': 'previewState()',
    '[class.is-completing]': 'completing()',
    '[class.is-archiving]': 'archiving()',
  },
})
export class KanbanTaskCard {
  readonly task = input.required<KanbanTask>();
  readonly deadlineState = input<KanbanDeadlineState | null>(null);
  readonly done = input(false);
  readonly previewState = input<KanbanCardPreviewState | null>(null);

  readonly opened = output<void>();
  readonly completed = output<void>();
  readonly archived = output<void>();
  readonly archiveAt = input<number | null>(null);
  readonly now = input(0);

  protected readonly completing = signal(false);
  protected readonly archiving = signal(false);

  protected readonly archiveLabel = computed(() => {
    const at = this.archiveAt();
    if (at === null) return null;

    const minutes = Math.max(0, Math.ceil((at - this.now()) / 60_000));
    if (minutes < 1) return 'Archivuje se…';
    if (minutes < 60) return `Do archivu za ${minutes} min`;
    const hours = Math.round(minutes / 60);
    if (hours < 48) return `Do archivu za ${hours} h`;
    return `Do archivu za ${Math.round(hours / 24)} dní`;
  });

  protected readonly visibleAssignees = computed(() =>
    this.task().assignees.slice(0, MAX_VISIBLE_ASSIGNEES),
  );

  protected readonly hiddenAssigneeCount = computed(() =>
    Math.max(0, this.task().assignees.length - MAX_VISIBLE_ASSIGNEES),
  );

  protected readonly deadlineLabel = computed(() => {
    switch (this.deadlineState()) {
      case 'overdue':
        return 'Po termínu';
      case 'today':
        return 'Dnes';
      default:
        return null;
    }
  });

  protected onArchive(event: Event): void {
    event.stopPropagation();
    if (this.archiving()) return;

    this.archiving.set(true);
    setTimeout(() => {
      this.archived.emit();
      this.archiving.set(false);
    }, 320);
  }

  protected onComplete(event: Event): void {
    event.stopPropagation();
    if (this.completing()) return;

    this.completing.set(true);
    setTimeout(() => {
      this.completed.emit();
      this.completing.set(false);
    }, 480);
  }
}
