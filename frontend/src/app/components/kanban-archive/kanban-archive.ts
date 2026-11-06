// Author: xbondao00

import { DatePipe } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArchive, lucideArchiveRestore, lucideSearch, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { KanbanColumn, KanbanTask } from '../../models/kanban.model';
import { KanbanAvatar } from '../kanban-avatar/kanban-avatar';
import { KanbanWeight } from '../kanban-weight/kanban-weight';

@Component({
  imports: [DatePipe, NgIcon, HlmButtonImports, HlmInputGroupImports, KanbanAvatar, KanbanWeight],
  providers: [provideIcons({ lucideArchive, lucideArchiveRestore, lucideSearch, lucideTrash2 })],
  selector: 'app-kanban-archive',
  templateUrl: './kanban-archive.html',
  styleUrl: './kanban-archive.scss',
})
export class KanbanArchive {
  readonly tasks = input<KanbanTask[]>([]);
  readonly columns = input<KanbanColumn[]>([]);

  readonly restored = output<string>();
  readonly deleted = output<string>();

  protected readonly query = signal('');
  protected readonly confirmingDeleteId = signal<string | null>(null);

  protected readonly filtered = computed(() => {
    const query = this.query().trim().toLocaleLowerCase('cs');
    if (!query) return this.tasks();

    return this.tasks().filter(
      (task) =>
        task.title.toLocaleLowerCase('cs').includes(query) ||
        (task.description ?? '').toLocaleLowerCase('cs').includes(query),
    );
  });

  protected columnName(columnId: string): string {
    return this.columns().find((column) => column.id === columnId)?.name ?? 'smazaný sloupec';
  }

  protected onDelete(taskId: string): void {
    if (this.confirmingDeleteId() !== taskId) {
      this.confirmingDeleteId.set(taskId);
      return;
    }
    this.confirmingDeleteId.set(null);
    this.deleted.emit(taskId);
  }
}
