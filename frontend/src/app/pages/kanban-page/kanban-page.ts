// Author: xbondao00

import { BreakpointObserver } from '@angular/cdk/layout';
import { NgTemplateOutlet } from '@angular/common';
import {
  CdkDrag,
  CdkDragDrop,
  CdkDragPlaceholder,
  CdkDropList,
  CdkDropListGroup,
} from '@angular/cdk/drag-drop';
import {
  afterNextRender,
  AnimationCallbackEvent,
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
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArchive,
  lucideArrowLeftToLine,
  lucideCheck,
  lucideChevronLeft,
  lucideChevronRight,
  lucideCircleCheck,
  lucideCornerDownRight,
  lucideLayoutDashboard,
  lucideListTodo,
  lucidePencil,
  lucidePlus,
  lucideTimer,
  lucideTrash2,
  lucideTriangleAlert,
  lucideUsers,
  lucideX,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import {
  DRAFT_TASK_ID,
  KanbanTaskSheet,
  KanbanTaskSheetResult,
} from '../../components/kanban-task-sheet/kanban-task-sheet';
import { KanbanCardPreviewState } from '../../components/kanban-task-card/kanban-task-card';
import { KanbanArchive } from '../../components/kanban-archive/kanban-archive';
import { KanbanAvatar } from '../../components/kanban-avatar/kanban-avatar';
import { KanbanTaskCard } from '../../components/kanban-task-card/kanban-task-card';
import { KANBAN_AUTO_ARCHIVE_OPTIONS, KanbanColumn } from '../../models/kanban.model';
import { KanbanBoardStore } from '../../services/kanban-board-store';

@Component({
  imports: [
    CdkDrag,
    CdkDragPlaceholder,
    CdkDropList,
    CdkDropListGroup,
    FormField,
    FormRoot,
    NgIcon,
    NgTemplateOutlet,
    HlmButtonImports,
    HlmInputImports,
    HlmSelectImports,
    KanbanArchive,
    KanbanAvatar,
    KanbanTaskCard,
    KanbanTaskSheet,
  ],
  providers: [
    provideIcons({
      lucideArchive,
      lucideArrowLeftToLine,
      lucideCheck,
      lucideChevronLeft,
      lucideChevronRight,
      lucideCircleCheck,
      lucideCornerDownRight,
      lucideLayoutDashboard,
      lucideListTodo,
      lucidePencil,
      lucidePlus,
      lucideTimer,
      lucideTrash2,
      lucideTriangleAlert,
      lucideUsers,
      lucideX,
    }),
  ],
  selector: 'app-kanban-page',
  host: {
    '[class.has-sheet]': 'isSheetOpen()',
    '(document:keydown)': 'onShortcut($event)',
  },
  styleUrls: [
    './kanban-page.scss',
    './kanban-board.scss',
    './kanban-compact.scss',
    './kanban-new-column.scss',
  ],
  templateUrl: './kanban-page.html',
})
export class KanbanPage implements OnInit {
  protected readonly store = inject(KanbanBoardStore);
  private readonly injector = inject(Injector);
  private readonly board = viewChild<ElementRef<HTMLElement>>('board');
  private readonly sheet = viewChild(KanbanTaskSheet);
  private readonly tabs = viewChild<ElementRef<HTMLElement>>('tabs');

  protected readonly autoArchiveOptions = KANBAN_AUTO_ARCHIVE_OPTIONS;
  protected readonly view = signal<'board' | 'archive'>('board');
  protected readonly compact = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 719px)')
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );
  protected readonly dragging = signal(false);
  protected readonly activeColumnId = signal<string | null>(null);
  private slideDirection = 1;
  private skipColumnAnimation = true;
  private touchStart: { x: number; y: number } | null = null;

  protected readonly isSheetOpen = signal(false);
  protected readonly editingTaskId = signal<string | null>(null);

  protected readonly editingTask = computed(() => {
    const taskId = this.editingTaskId();
    return taskId ? this.store.findTask(taskId) : null;
  });

  protected readonly savingTask = signal(false);

  private readonly preview = computed(() =>
    this.isSheetOpen() ? (this.sheet()?.preview() ?? null) : null,
  );

  private readonly previewPlacement = computed(() => {
    const preview = this.preview();
    return preview ? `${preview.task.id}:${preview.task.columnId}` : null;
  });

  protected readonly boardColumns = computed<KanbanColumn[]>(() => {
    const columns = this.store.visibleColumns();
    const preview = this.preview();
    if (!preview) return columns;

    const { task } = preview;
    return columns.map((column) => {
      const index = column.tasks.findIndex((item) => item.id === task.id);

      if (column.id === task.columnId) {
        if (index < 0) return { ...column, tasks: [...column.tasks, task] };
        const tasks = [...column.tasks];
        tasks[index] = task;
        return { ...column, tasks };
      }

      return index < 0
        ? column
        : { ...column, tasks: column.tasks.filter((item) => item.id !== task.id) };
    });
  });

  protected readonly activeColumn = computed(() => {
    const columns = this.boardColumns();
    return columns.find((column) => column.id === this.activeColumnId()) ?? columns[0] ?? null;
  });

  protected readonly displayedColumns = computed<KanbanColumn[]>(() => {
    if (!this.compact()) return this.boardColumns();
    const active = this.activeColumn();
    return this.isAddingColumn() || !active ? [] : [active];
  });

  protected readonly isAddingColumn = signal(false);
  protected readonly newColumnNudging = signal(false);
  protected readonly newColumnPosition = signal(0);
  protected readonly newColumnSlots = computed(() => [
    { position: 0, label: 'Na začátek' },
    ...this.store.columns().map((column, index) => ({
      position: index + 1,
      label: `Za „${column.name}“`,
    })),
  ]);
  protected readonly newColumnModel = signal({ name: '' });
  protected readonly newColumnForm = form(this.newColumnModel, (schema) => {
    required(schema.name);
    maxLength(schema.name, 50);
  });

  protected readonly renamingColumnId = signal<string | null>(null);
  protected readonly renameModel = signal({ name: '' });
  protected readonly renameNudging = signal(false);
  protected readonly renameDirty = computed(() => {
    const column = this.store.columns().find((item) => item.id === this.renamingColumnId());
    return !!column && this.renameModel().name.trim() !== column.name;
  });
  protected readonly renameForm = form(this.renameModel, (schema) => {
    required(schema.name);
    maxLength(schema.name, 50);
  });

  protected readonly deletingColumnId = signal<string | null>(null);
  protected readonly deleteTargetId = signal<string>('');

  constructor() {
    const ticker = setInterval(() => void this.store.tick(), 30_000);
    inject(DestroyRef).onDestroy(() => clearInterval(ticker));

    effect(() => {
      this.compact();
      this.skipNextColumnAnimations();
    });

    effect(() => {
      const preview = this.preview();
      if (!preview || !this.compact()) return;
      if (preview.task.columnId !== this.activeColumn()?.id)
        this.selectColumn(preview.task.columnId);
    });

    effect(() => {
      if (!this.previewPlacement()) return;

      const before = this.snapshotPositions();
      this.afterRender(() => {
        this.playFlip(before);
        this.scrollToBoardElement('app-kanban-task-card[data-preview]');
      });
    });
  }

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }

  protected previewStateOf(taskId: string): KanbanCardPreviewState | null {
    const preview = this.preview();
    return preview?.task.id === taskId ? preview.state : null;
  }

  protected isLocked(taskId: string): boolean {
    const state = this.previewStateOf(taskId);
    return state === 'new' || state === 'dirty';
  }

  protected toggleView(): void {
    this.view.update((view) => (view === 'board' ? 'archive' : 'board'));
  }

  protected columnIndex(columnId: string): number {
    return this.store.columns().findIndex((column) => column.id === columnId);
  }

  protected selectColumn(columnId: string): void {
    const current = this.columnIndex(this.activeColumn()?.id ?? '');
    const next = this.columnIndex(columnId);
    this.slideDirection = this.isAddingColumn() ? 1 : next >= current ? 1 : -1;
    this.isAddingColumn.set(false);
    this.activeColumnId.set(columnId);

    this.afterRender(() =>
      this.tabs()
        ?.nativeElement.querySelector(`[data-tab-id="${columnId}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }),
    );
  }

  protected onTouchStart(event: TouchEvent): void {
    if (!this.compact() || event.touches.length !== 1) return;
    const touch = event.touches[0];
    this.touchStart = { x: touch.clientX, y: touch.clientY };
  }

  protected onTouchEnd(event: TouchEvent): void {
    const start = this.touchStart;
    this.touchStart = null;
    if (!start || this.dragging() || this.isAddingColumn()) return;

    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;

    const columns = this.store.columns();
    const target = columns[this.columnIndex(this.activeColumn()?.id ?? '') + (dx < 0 ? 1 : -1)];
    if (target) this.selectColumn(target.id);
  }

  protected onTabDrop(event: CdkDragDrop<string>): void {
    const taskId = event.item.data as string;
    const columnId = event.container.data;
    if (taskId === DRAFT_TASK_ID || this.store.findTask(taskId)?.columnId === columnId) return;

    const target = this.store.columns().find((column) => column.id === columnId);
    void this.store.moveTask(taskId, columnId, target?.tasks.length ?? 0);
  }

  protected onColumnEnter(event: AnimationCallbackEvent): void {
    const className = this.compact()
      ? this.slideDirection > 0
        ? 'slide-in-right'
        : 'slide-in-left'
      : 'column-enter';
    this.runAnimation(event, className, false);
  }

  protected onColumnLeave(event: AnimationCallbackEvent): void {
    const className = this.compact()
      ? this.slideDirection > 0
        ? 'slide-out-left'
        : 'slide-out-right'
      : 'column-leave';
    this.runAnimation(event, className, true);
  }

  protected autoArchiveKey(minutes: number | null): string {
    return minutes === null ? 'manual' : `${minutes}`;
  }

  protected readonly autoArchiveLabel = (key: unknown): string => {
    const option = this.autoArchiveOptions.find(
      (item) => this.autoArchiveKey(item.minutes) === key,
    );
    if (!option) return '';
    return `Do archivu: ${option.minutes === null ? 'ručně' : option.label.toLowerCase()}`;
  };

  protected readonly columnNameOf = (columnId: unknown): string =>
    this.store.columns().find((column) => column.id === columnId)?.name ?? '';

  protected onAutoArchiveChange(columnId: string, key: string | null | undefined): void {
    if (!key) return;
    void this.store.setAutoArchive(columnId, key === 'manual' ? null : Number(key));
  }

  protected async onTaskArchived(): Promise<void> {
    const taskId = this.editingTaskId();
    if (!taskId) return;

    this.closeSheet();
    await this.store.archiveTask(taskId);
  }

  protected openNewTask(): void {
    if (this.blockedByUnsavedChanges()) return;
    this.view.set('board');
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

  protected async onTaskSaved(result: KanbanTaskSheetResult): Promise<void> {
    this.savingTask.set(true);
    try {
      if (await this.saveTask(result)) this.closeSheet();
    } finally {
      this.savingTask.set(false);
    }
  }

  protected async onTaskDeleted(): Promise<void> {
    const taskId = this.editingTaskId();
    if (taskId && (await this.store.deleteTask(taskId))) this.closeSheet();
  }

  protected onDrop(event: CdkDragDrop<string>): void {
    const taskId = event.item.data as string;
    if (taskId === DRAFT_TASK_ID) return;
    const columnId = event.container.data;
    const position = this.resolvePosition(columnId, taskId, event.currentIndex);

    void this.store.moveTask(taskId, columnId, position);
  }

  protected onShortcut(event: KeyboardEvent): void {
    if (event.key !== 'n' && event.key !== 'N') return;
    if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;

    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;

    event.preventDefault();
    this.openNewTask();
  }

  protected toggleFilter(filter: string): void {
    this.store.assigneeFilter.update((current) => (current === filter ? 'all' : filter));
  }

  protected shiftColumn(columnId: string, offset: number): void {
    const before = this.snapshotPositions();
    void this.store.shiftColumn(columnId, offset);
    this.afterRender(() => this.playFlip(before));
  }

  protected onGhostLeave(event: AnimationCallbackEvent): void {
    this.runAnimation(event, 'ghost-leave', true);
  }

  protected pickNewColumnPosition(position: number): void {
    this.newColumnPosition.set(position);
    this.afterRender(() => this.scrollToBoardElement('.column--ghost'));
  }

  protected cancelAddColumn(): void {
    if (this.newColumnModel().name.trim()) {
      this.restartAnimation(this.newColumnNudging);
      return;
    }
    this.isAddingColumn.set(false);
  }

  protected cancelRename(): void {
    if (this.renameDirty()) {
      this.restartAnimation(this.renameNudging);
      return;
    }
    this.renamingColumnId.set(null);
  }

  protected startAddColumn(): void {
    this.newColumnModel.set({ name: '' });
    this.newColumnPosition.set(0);
    this.isAddingColumn.set(true);
    this.focusAfterRender('.column--new input');
  }

  protected async onAddColumn(event: Event): Promise<void> {
    event.preventDefault();
    const name = this.newColumnModel().name.trim();
    if (!name) return;

    const columnId = await this.store.addColumn(name, this.newColumnPosition());
    if (!columnId) return;
    if (this.compact()) {
      this.slideDirection = 1;
      this.activeColumnId.set(columnId);
    }

    this.skipNextColumnAnimations();
    this.isAddingColumn.set(false);
    this.afterRender(() => this.scrollToBoardElement(`#column-${columnId}`));
  }

  protected startRename(column: KanbanColumn): void {
    this.deletingColumnId.set(null);
    this.renameModel.set({ name: column.name });
    this.renamingColumnId.set(column.id);
    this.focusAfterRender('.column__rename input', true);
  }

  protected async onRename(event: Event): Promise<void> {
    event.preventDefault();
    const columnId = this.renamingColumnId();
    const name = this.renameModel().name.trim();
    if (!columnId || !name) return;

    this.renamingColumnId.set(null);
    await this.store.renameColumn(columnId, name);
  }

  protected startDelete(column: KanbanColumn): void {
    this.renamingColumnId.set(null);
    const fallback = this.store.columns().find((item) => item.id !== column.id);
    this.deleteTargetId.set(fallback?.id ?? '');
    this.deletingColumnId.set(column.id);
  }

  protected async confirmDelete(column: KanbanColumn): Promise<void> {
    const target = column.tasks.length > 0 ? this.deleteTargetId() : null;
    if (await this.store.deleteColumn(column.id, target)) this.deletingColumnId.set(null);
  }

  protected otherColumns(columnId: string): KanbanColumn[] {
    return this.store.columns().filter((column) => column.id !== columnId);
  }

  protected fullColumn(columnId: string): KanbanColumn | undefined {
    return this.store.columns().find((column) => column.id === columnId);
  }

  private async saveTask(result: KanbanTaskSheetResult): Promise<boolean> {
    const task = this.editingTask();
    if (!task) return this.store.createTask(result.columnId, result.draft);

    if (!(await this.store.updateTask(task.id, result.draft))) return false;

    if (task.columnId !== result.columnId) {
      const target = this.store.columns().find((column) => column.id === result.columnId);
      await this.store.moveTask(task.id, result.columnId, target?.tasks.length ?? 0);
    }
    return true;
  }

  private blockedByUnsavedChanges(): boolean {
    const sheet = this.sheet();
    if (!this.isSheetOpen() || !sheet?.isDirty()) return false;

    sheet.nudge();
    return true;
  }

  private runAnimation(event: AnimationCallbackEvent, className: string, leaving: boolean): void {
    if (this.skipColumnAnimation) {
      event.animationComplete();
      return;
    }

    const element = event.target as HTMLElement;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      element.removeEventListener('animationend', onEnd);
      if (!leaving) element.classList.remove(className);
      event.animationComplete();
    };
    const onEnd = (animationEvent: AnimationEvent) => {
      if (animationEvent.target === element) finish();
    };

    element.addEventListener('animationend', onEnd);
    element.classList.add(className);
    setTimeout(finish, 600);
  }

  private snapshotPositions(): Map<string, DOMRect> {
    const elements =
      this.board()?.nativeElement.querySelectorAll<HTMLElement>('[data-flip-id]') ?? [];
    return new Map(
      [...elements].map((element) => [element.dataset['flipId']!, element.getBoundingClientRect()]),
    );
  }

  private playFlip(before: Map<string, DOMRect>): void {
    const elements =
      this.board()?.nativeElement.querySelectorAll<HTMLElement>('[data-flip-id]') ?? [];

    for (const element of elements) {
      const previous = before.get(element.dataset['flipId']!);
      if (!previous) continue;

      const current = element.getBoundingClientRect();
      const dx = previous.left - current.left;
      const dy = previous.top - current.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;

      element.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
        { duration: 340, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      );
    }
  }

  private focusAfterRender(selector: string, select = false): void {
    this.afterRender(() => {
      const input = this.board()?.nativeElement.querySelector<HTMLInputElement>(selector);
      input?.focus();
      if (select) input?.select();
    });
  }

  private afterRender(callback: () => void): void {
    afterNextRender(callback, { injector: this.injector });
  }

  private scrollToBoardElement(selector: string): void {
    this.board()
      ?.nativeElement.querySelector(selector)
      ?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }

  private skipNextColumnAnimations(): void {
    this.skipColumnAnimation = true;
    this.afterRender(() => (this.skipColumnAnimation = false));
  }

  private restartAnimation(flag: { set(value: boolean): void }): void {
    flag.set(false);
    requestAnimationFrame(() => flag.set(true));
  }

  private resolvePosition(columnId: string, taskId: string, visibleIndex: number): number {
    const full = this.fullColumn(columnId)?.tasks.filter((task) => task.id !== taskId) ?? [];
    const visible =
      this.store
        .visibleColumns()
        .find((column) => column.id === columnId)
        ?.tasks.filter((task) => task.id !== taskId) ?? [];

    if (visibleIndex < visible.length) {
      return full.findIndex((task) => task.id === visible[visibleIndex].id);
    }

    const lastVisible = visible.at(-1);
    return lastVisible ? full.findIndex((task) => task.id === lastVisible.id) + 1 : full.length;
  }
}
