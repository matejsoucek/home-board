// Author: xbondao00

import { Component, input, output } from '@angular/core';
import { KanbanTask } from '../../models/kanban.model';

export type KanbanCardPreviewState = 'editing' | 'dirty' | 'new';

@Component({
  selector: 'app-kanban-task-card',
  templateUrl: './kanban-task-card.html',
  styleUrl: './kanban-task-card.scss',
  host: {
    '[attr.data-preview]': 'previewState()',
  },
})
export class KanbanTaskCard {
  readonly task = input.required<KanbanTask>();
  readonly previewState = input<KanbanCardPreviewState | null>(null);

  readonly opened = output<void>();
}
