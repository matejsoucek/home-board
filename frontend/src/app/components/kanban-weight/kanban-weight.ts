// Author: xbondao00

import { booleanAttribute, Component, computed, input, model, signal } from '@angular/core';
import { KANBAN_WEIGHT_LABELS, KANBAN_WEIGHTS } from '../../models/kanban.model';

@Component({
  selector: 'app-kanban-weight',
  templateUrl: './kanban-weight.html',
  styleUrl: './kanban-weight.scss',
  host: {
    '[class]': "'kanban-weight kanban-weight--' + size()",
    '[class.is-interactive]': 'interactive()',
    '[class.is-previewing]': 'hovered() > 0',
  },
})
export class KanbanWeight {
  readonly value = model(1);
  readonly interactive = input(false, { transform: booleanAttribute });
  readonly showLabel = input(false, { transform: booleanAttribute });
  readonly size = input<'sm' | 'lg'>('sm');

  protected readonly levels = KANBAN_WEIGHTS;
  protected readonly labels = KANBAN_WEIGHT_LABELS;
  protected readonly hovered = signal(0);

  protected readonly shown = computed(() => this.hovered() || this.value());

  protected select(level: number): void {
    this.value.set(level);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowUp'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowDown'
          ? -1
          : 0;
    if (!step) return;

    event.preventDefault();
    const next = Math.min(this.levels.length, Math.max(1, this.value() + step));
    this.value.set(next);
    const buttons = (event.currentTarget as HTMLElement).parentElement?.querySelectorAll('button');
    buttons?.[next - 1]?.focus();
  }
}
