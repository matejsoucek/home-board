// Author: xbondao00

import { Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideRotateCcw } from '@ng-icons/lucide';
import { KanbanTask } from '../../models/kanban.model';
import { KanbanAvatar } from '../kanban-avatar/kanban-avatar';

@Component({
  imports: [NgIcon, KanbanAvatar],
  providers: [provideIcons({ lucideCheck, lucideRotateCcw })],
  selector: 'app-kanban-task-card',
  templateUrl: './kanban-task-card.html',
  styleUrl: './kanban-task-card.scss',
})
export class KanbanTaskCard {
  readonly task = input.required<KanbanTask>();
  readonly archived = input(false);

  readonly opened = output<void>();
  readonly completed = output<void>();
  readonly restored = output<void>();
}
