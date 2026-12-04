// Author: xbondao00

import { Component, computed, input, output, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import { KanbanTask } from '../../models/kanban.model';
import { KanbanAvatar } from '../kanban-avatar/kanban-avatar';

export type KanbanCardPreviewState = 'editing' | 'dirty' | 'new';

export type KanbanCardTask = Pick<KanbanTask, 'id' | 'title' | 'description' | 'assignees'>;

const COMPLETE_ANIMATION_MS = 340;
const MAX_VISIBLE_ASSIGNEES = 3;

@Component({
  imports: [NgIcon, KanbanAvatar],
  providers: [provideIcons({ lucideCheck })],
  selector: 'app-kanban-task-card',
  templateUrl: './kanban-task-card.html',
  styleUrl: './kanban-task-card.scss',
  host: {
    '[attr.data-preview]': 'previewState()',
    '[class.is-completing]': 'completing()',
  },
})
export class KanbanTaskCard {
  readonly task = input.required<KanbanCardTask>();
  readonly previewState = input<KanbanCardPreviewState | null>(null);

  readonly opened = output<void>();
  readonly completed = output<void>();

  protected readonly completing = signal(false);

  protected readonly visibleAssignees = computed(() =>
    this.task().assignees.slice(0, MAX_VISIBLE_ASSIGNEES),
  );

  protected readonly hiddenAssigneeCount = computed(() =>
    Math.max(0, this.task().assignees.length - MAX_VISIBLE_ASSIGNEES),
  );

  protected complete(): void {
    if (this.completing()) return;

    this.completing.set(true);
    setTimeout(() => this.completed.emit(), COMPLETE_ANIMATION_MS);
  }
}
