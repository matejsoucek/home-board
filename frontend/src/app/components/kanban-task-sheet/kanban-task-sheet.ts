// Author: xbondao00

import { DatePipe } from '@angular/common';
import { Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, min, required } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArchive,
  lucideCheck,
  lucideChevronRight,
  lucideCircleCheck,
  lucideTrash2,
  lucideX,
} from '@ng-icons/lucide';
import { MonthLabels, provideBrnCalendarI18n } from '@spartan-ng/brain/calendar';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDatePickerImports } from '@spartan-ng/helm/date-picker';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { KanbanColumn, KanbanTask, KanbanTaskDraft, KanbanUser } from '../../models/kanban.model';
import { KanbanAvatar } from '../kanban-avatar/kanban-avatar';
import { KanbanCardPreviewState } from '../kanban-task-card/kanban-task-card';
import { KanbanWeight } from '../kanban-weight/kanban-weight';

export const DRAFT_TASK_ID = 'draft';

export interface KanbanTaskSheetResult {
  columnId: string;
  draft: KanbanTaskDraft;
}

export interface KanbanTaskPreview {
  state: KanbanCardPreviewState;
  task: KanbanTask;
}

interface KanbanTaskFormModel {
  title: string;
  description: string;
  columnId: string;
  deadline: string;
  weight: number;
  price: number | null;
  assigneeIds: string[];
}

type FormKey = keyof KanbanTaskFormModel;

type DeadlinePreset = 'tonight' | 'tomorrow' | 'weekend' | 'week';

const DEFAULT_DEADLINE_TIME = '18:00';

const CZECH_MONTHS: MonthLabels = [
  'leden',
  'únor',
  'březen',
  'duben',
  'květen',
  'červen',
  'červenec',
  'srpen',
  'září',
  'říjen',
  'listopad',
  'prosinec',
];

const CZECH_WEEKDAYS = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];

const CZECH_CALENDAR = {
  formatWeekdayName: (index: number) => ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'][index],
  months: (): MonthLabels => [...CZECH_MONTHS],
  years: (startYear?: number, endYear?: number) => {
    const currentYear = new Date().getFullYear();
    const first = startYear ?? currentYear - 5;
    const last = endYear ?? currentYear + 10;
    return Array.from({ length: last - first + 1 }, (_, index) => first + index);
  },
  formatHeader: (month: number, year: number) => `${CZECH_MONTHS[month]} ${year}`,
  formatMonth: (month: number) => CZECH_MONTHS[month],
  formatYear: (year: number) => `${year}`,
  labelPrevious: () => 'Předchozí měsíc',
  labelNext: () => 'Další měsíc',
  labelWeekday: (index: number) => CZECH_WEEKDAYS[index],
  firstDayOfWeek: () => 1 as const,
};

const IGNORED_OUTSIDE_TARGETS =
  'button, a, input, select, textarea, label, [role="button"], app-kanban-task-card, .cdk-drag-preview';

@Component({
  imports: [
    DatePipe,
    FormField,
    FormRoot,
    NgIcon,
    HlmButtonImports,
    HlmDatePickerImports,
    HlmInputImports,
    HlmInputGroupImports,
    HlmLabelImports,
    HlmSelectImports,
    HlmSheetImports,
    HlmTextareaImports,
    KanbanAvatar,
    KanbanWeight,
  ],
  providers: [
    provideBrnCalendarI18n(CZECH_CALENDAR),
    provideIcons({
      lucideArchive,
      lucideCheck,
      lucideChevronRight,
      lucideCircleCheck,
      lucideTrash2,
      lucideX,
    }),
  ],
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
  readonly columns = input<KanbanColumn[]>([]);
  readonly members = input<KanbanUser[]>([]);
  readonly currentUserId = input<string | null>(null);
  readonly saving = input(false);

  readonly saved = output<KanbanTaskSheetResult>();
  readonly deleted = output<void>();
  readonly archived = output<void>();
  readonly closed = output<void>();

  protected readonly presets: { id: DeadlinePreset; label: string }[] = [
    { id: 'tonight', label: 'Dnes večer' },
    { id: 'tomorrow', label: 'Zítra' },
    { id: 'weekend', label: 'O víkendu' },
    { id: 'week', label: 'Za týden' },
  ];

  protected readonly isEdit = computed(() => this.task() !== null);

  private readonly initialModel = computed<KanbanTaskFormModel>(() => {
    const task = this.task();
    const currentUserId = this.currentUserId();
    this.open();

    if (task) {
      return {
        title: task.title,
        description: task.description ?? '',
        columnId: task.columnId,
        deadline: task.deadline ? toLocalInput(new Date(task.deadline)) : '',
        weight: task.weight,
        price: task.price,
        assigneeIds: task.assignees.map((user) => user.id),
      };
    }

    return {
      title: '',
      description: '',
      columnId: (this.columns().find((column) => !column.isDone) ?? this.columns()[0])?.id ?? '',
      deadline: '',
      weight: 2,
      price: null,
      assigneeIds: currentUserId ? [currentUserId] : [],
    };
  });

  protected readonly model = linkedSignal(() => this.initialModel());

  protected readonly taskForm = form(this.model, (schema) => {
    required(schema.title);
    maxLength(schema.title, 150);
    maxLength(schema.description, 2000);
    min(schema.price, 0);
    required(schema.columnId);
  });

  readonly isDirty = computed(() => {
    const current = normalize(this.model());
    const initial = normalize(this.initialModel());
    return (Object.keys(current) as FormKey[]).some((key) => current[key] !== initial[key]);
  });

  protected readonly canSave = computed(
    () => this.isDirty() && this.model().title.trim() !== '' && this.taskForm().valid(),
  );

  protected readonly confirmingDelete = linkedSignal(() => {
    this.task();
    this.open();
    return false;
  });

  protected readonly warning = linkedSignal(() => {
    this.open();
    this.task();
    return false;
  });

  protected readonly nudging = signal(false);

  protected readonly activePreset = computed(() => {
    const deadline = this.model().deadline;
    return (
      this.presets.find((preset) => toLocalInput(presetDate(preset.id)) === deadline)?.id ?? null
    );
  });

  readonly preview = computed<KanbanTaskPreview | null>(() => {
    if (!this.open()) return null;

    const model = this.model();
    const task = this.task();
    const members = this.members();
    const deadline = model.deadline ? new Date(model.deadline) : null;
    const createdBy = task?.createdBy ??
      members.find((member) => member.id === this.currentUserId()) ?? {
        id: '',
        username: '',
        displayName: 'Já',
        profilePictureUrl: null,
      };

    return {
      state: !task ? 'new' : this.isDirty() ? 'dirty' : 'editing',
      task: {
        id: task?.id ?? DRAFT_TASK_ID,
        columnId: model.columnId,
        title: model.title.trim(),
        description: model.description.trim() || null,
        createdBy,
        assignees: members.filter((member) => model.assigneeIds.includes(member.id)),
        deadline: deadline && !Number.isNaN(deadline.getTime()) ? deadline.toISOString() : null,
        weight: model.weight,
        price: toPrice(model.price),
        position: task?.position ?? Number.MAX_SAFE_INTEGER,
        createdAt: task?.createdAt ?? new Date().toISOString(),
        completedAt: task?.completedAt ?? null,
        isArchived: false,
        archivedAt: null,
      },
    };
  });

  protected readonly deadlineDate = computed(() => {
    const deadline = this.model().deadline;
    return deadline ? new Date(deadline) : undefined;
  });

  protected readonly deadlineTime = computed(() => this.model().deadline.slice(11, 16) || null);

  protected readonly timeSlots = computed(() => {
    const slots = Array.from({ length: 48 }, (_, index) => {
      const hours = Math.floor(index / 2)
        .toString()
        .padStart(2, '0');
      return `${hours}:${index % 2 ? '30' : '00'}`;
    });
    const current = this.deadlineTime();
    return current && !slots.includes(current) ? [...slots, current].sort() : slots;
  });

  protected readonly formatDeadlineDay = (date: Date): string =>
    `${CZECH_WEEKDAYS[date.getDay()]} ${date.getDate()}. ${date.getMonth() + 1}. ${date.getFullYear()}`;

  protected setDeadlineDay(date: Date | null): void {
    if (!date) return;
    const time = this.deadlineTime() ?? DEFAULT_DEADLINE_TIME;
    const pad = (value: number) => value.toString().padStart(2, '0');
    const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    this.model.update((model) => ({ ...model, deadline: `${day}T${time}` }));
  }

  protected setDeadlineTime(time: string | null | undefined): void {
    if (!time) return;
    const day = this.model().deadline.slice(0, 10) || toLocalInput(new Date()).slice(0, 10);
    this.model.update((model) => ({ ...model, deadline: `${day}T${time}` }));
  }

  protected isChanged(key: FormKey): boolean {
    return normalize(this.model())[key] !== normalize(this.initialModel())[key];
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

  protected readonly selectedColumnName = computed(
    () => this.columns().find((column) => column.id === this.model().columnId)?.name ?? '',
  );

  protected setColumn(columnId: string): void {
    this.model.update((model) => ({ ...model, columnId }));
  }

  protected setWeight(weight: number): void {
    this.model.update((model) => ({ ...model, weight }));
  }

  protected setDeadlinePreset(preset: DeadlinePreset | null): void {
    this.model.update((model) => ({
      ...model,
      deadline: preset ? toLocalInput(presetDate(preset)) : '',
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
    const target = event.target as HTMLElement | null;
    if (event.defaultPrevented || target?.closest('[aria-expanded="true"]')) return;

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
      columnId: model.columnId,
      draft: {
        title: model.title.trim(),
        description: model.description.trim() || null,
        assigneeIds: model.assigneeIds,
        deadline: model.deadline ? new Date(model.deadline).toISOString() : null,
        weight: model.weight,
        price: toPrice(model.price),
      },
    });
  }

  protected onArchive(): void {
    if (this.isDirty()) {
      this.nudge();
      return;
    }
    this.archived.emit();
  }

  protected onDelete(): void {
    if (!this.confirmingDelete()) {
      this.confirmingDelete.set(true);
      return;
    }
    this.deleted.emit();
  }
}

function normalize(model: KanbanTaskFormModel): Record<FormKey, string | number | null> {
  return {
    title: model.title.trim(),
    description: model.description.trim(),
    columnId: model.columnId,
    deadline: model.deadline,
    weight: model.weight,
    price: toPrice(model.price),
    assigneeIds: [...model.assigneeIds].sort().join(','),
  };
}

function toPrice(price: number | null): number | null {
  if (price === null || (price as unknown) === '') return null;
  const value = Number(price);
  return Number.isNaN(value) ? null : value;
}

function toLocalInput(date: Date): string {
  const pad = (value: number) => value.toString().padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

function presetDate(preset: DeadlinePreset): Date {
  const date = new Date();
  date.setSeconds(0, 0);

  switch (preset) {
    case 'tonight':
      date.setHours(20, 0);
      break;
    case 'tomorrow':
      date.setDate(date.getDate() + 1);
      date.setHours(18, 0);
      break;
    case 'weekend':
      date.setDate(date.getDate() + ((6 - date.getDay() + 7) % 7 || 7));
      date.setHours(12, 0);
      break;
    case 'week':
      date.setDate(date.getDate() + 7);
      date.setHours(18, 0);
      break;
  }

  return date;
}
