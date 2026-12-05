// Author: xbondao00

import { Component, computed, input } from '@angular/core';
import { KanbanUser } from '../../models/kanban.model';

@Component({
  selector: 'app-kanban-avatar',
  templateUrl: './kanban-avatar.html',
  styleUrl: './kanban-avatar.scss',
  host: {
    '[attr.title]': 'user().displayName',
  },
})
export class KanbanAvatar {
  readonly user = input.required<KanbanUser>();

  protected readonly initials = computed(() =>
    this.user()
      .displayName.split(' ')
      .map((part) => part.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase(),
  );
}
