// Author: xbondao00

import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  KanbanCardPreviewState,
  KanbanCardTask,
  KanbanTaskCard,
} from '../../components/kanban-task-card/kanban-task-card';
import {
  DRAFT_TASK_ID,
  KanbanTaskSheet,
} from '../../components/kanban-task-sheet/kanban-task-sheet';
import { KanbanTaskDraft } from '../../models/kanban.model';
import { KanbanBoardStore } from '../../services/kanban-board-store';

const SIDE_BY_SIDE_MIN_WIDTH = 1024;
const SHEET_WIDTH = 448;
const SHEET_GAP = 24;

@Component({
  imports: [NgIcon, HlmButtonImports, KanbanTaskCard, KanbanTaskSheet],
  providers: [provideIcons({ lucidePlus })],
  selector: 'app-kanban-page',
  host: {
    '(document:keydown)': 'onShortcut($event)',
  },
  styleUrl: './kanban-page.scss',
  templateUrl: './kanban-page.html',
})
export class KanbanPage implements OnInit {
  protected readonly store = inject(KanbanBoardStore);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly board = viewChild<ElementRef<HTMLElement>>('board');
  private readonly header = viewChild.required<ElementRef<HTMLElement>>('header');
  private readonly sheet = viewChild(KanbanTaskSheet);

  protected readonly isSheetOpen = signal(false);
  protected readonly editingTaskId = signal<string | null>(null);
  protected readonly savingTask = signal(false);
  protected readonly boardScale = signal(1);
  protected readonly actionShift = signal(0);

  protected readonly editingTask = computed(() => {
    const taskId = this.editingTaskId();
    return this.store.tasks().find((task) => task.id === taskId) ?? null;
  });

  private readonly preview = computed(() =>
    this.isSheetOpen() ? (this.sheet()?.preview() ?? null) : null,
  );

  private readonly previewTaskId = computed(() => this.preview()?.task.id ?? null);

  protected readonly boardTasks = computed<KanbanCardTask[]>(() => {
    const tasks = this.store.tasks();
    const preview = this.preview();
    if (!preview) return tasks;

    if (!tasks.some((task) => task.id === preview.task.id)) return [...tasks, preview.task];
    return tasks.map((task) => (task.id === preview.task.id ? preview.task : task));
  });

  constructor() {
    const observer = new ResizeObserver(() => this.fitBesideSheet());
    observer.observe(this.host.nativeElement);
    inject(DestroyRef).onDestroy(() => observer.disconnect());

    effect(() => {
      this.isSheetOpen();
      this.board();
      afterNextRender(() => this.fitBesideSheet(), { injector: this.injector });
    });

    effect(() => {
      if (!this.previewTaskId()) return;
      afterNextRender(
        () =>
          this.board()
            ?.nativeElement.querySelector('app-kanban-task-card[data-preview]')
            ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }),
        { injector: this.injector },
      );
    });
  }

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }

  protected previewStateOf(taskId: string): KanbanCardPreviewState | null {
    const preview = this.preview();
    return preview?.task.id === taskId ? preview.state : null;
  }

  protected openNewTask(): void {
    if (this.blockedByUnsavedChanges()) return;
    this.editingTaskId.set(null);
    this.isSheetOpen.set(true);
  }

  protected openTask(taskId: string): void {
    if (taskId === DRAFT_TASK_ID) return;
    if (this.isSheetOpen() && this.editingTaskId() === taskId) return;
    if (this.blockedByUnsavedChanges()) return;
    this.editingTaskId.set(taskId);
    this.isSheetOpen.set(true);
  }

  protected closeSheet(): void {
    this.isSheetOpen.set(false);
  }

  protected async onTaskSaved(draft: KanbanTaskDraft): Promise<void> {
    this.savingTask.set(true);
    try {
      const task = this.editingTask();
      const saved = task
        ? await this.store.updateTask(task.id, draft)
        : await this.store.createTask(draft);
      if (saved) this.closeSheet();
    } finally {
      this.savingTask.set(false);
    }
  }

  protected async onTaskDeleted(): Promise<void> {
    const taskId = this.editingTaskId();
    if (!taskId) return;
    this.closeSheet();
    await this.store.deleteTask(taskId);
  }

  protected onTaskCompleted(taskId: string): void {
    this.withLayoutTransition(() => void this.store.completeTask(taskId));
  }

  protected onShortcut(event: KeyboardEvent): void {
    if (event.key !== 'n' && event.key !== 'N') return;
    if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;

    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;

    event.preventDefault();
    this.openNewTask();
  }

  private withLayoutTransition(change: () => void): void {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reducedMotion) {
      change();
      return;
    }

    document.startViewTransition(
      () =>
        new Promise<void>((resolve) => {
          change();
          afterNextRender(() => resolve(), { injector: this.injector });
        }),
    );
  }

  private fitBesideSheet(): void {
    const hostRect = this.host.nativeElement.getBoundingClientRect();
    const board = this.board()?.nativeElement;

    if (!this.isSheetOpen() || !board || hostRect.width < SIDE_BY_SIDE_MIN_WIDTH) {
      this.boardScale.set(1);
      this.actionShift.set(0);
      return;
    }

    const freeRight = hostRect.right - SHEET_WIDTH - SHEET_GAP;
    const boardRect = board.getBoundingClientRect();
    const padding = parseFloat(getComputedStyle(board).paddingLeft);
    const contentLeft = boardRect.left + padding;
    const contentWidth = board.clientWidth - padding * 2;
    const headerRight = this.header().nativeElement.getBoundingClientRect().right;

    this.boardScale.set(Math.min(1, (freeRight - contentLeft) / contentWidth));
    this.actionShift.set(Math.min(0, freeRight - headerRight));
  }

  private blockedByUnsavedChanges(): boolean {
    const sheet = this.sheet();
    if (!this.isSheetOpen() || !sheet?.isDirty()) return false;

    sheet.nudge();
    return true;
  }
}
