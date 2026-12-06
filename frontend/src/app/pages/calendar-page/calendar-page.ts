// Author: Mykola Bondar (xbondam00)

import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal, Signal, WritableSignal } from '@angular/core';
import { FieldTree, form, FormField, FormRoot, required, validate } from '@angular/forms/signals';
import { finalize } from 'rxjs';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { DataState } from '../../enums/data-state.model';
import { CalendarEventResponse, UpdateCalendarEventRequest } from '../../models/calendar.model';
import { EventTimeRangePipe } from '../../pipes/event-time-range.pipe';
import { CalendarStore } from '../../services/calendar-store';
import { toDateKey, toLocalDatetime } from '../../utils/calendar-date.util';

export interface CalendarDayGroup {
  dateLabel: string;
  events: CalendarEventResponse[];
}

export interface CalendarGridDay {
  date: Date;
  dateKey: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  events: CalendarEventResponse[];
}

export type InlineEditField = 'title' | 'time' | 'description' | 'all';
interface InlineEditTarget {
  eventId: string;
  field: InlineEditField;
  isNew: boolean;
}

interface CalendarEventFormModel {
  title: string;
  description: string;
  startTime: string;
  endTime: string;
}

const EMPTY_EVENT_FORM: CalendarEventFormModel = {
  title: '',
  description: '',
  startTime: '',
  endTime: '',
};

@Component({
  imports: [
    HlmButtonImports,
    HlmSeparatorImports,
    HlmInputImports,
    HlmLabelImports,
    FormField,
    FormRoot,
    DatePipe,
    EventTimeRangePipe,
  ],
  providers: [CalendarStore],
  selector: 'app-calendar-page',
  styleUrl: './calendar-page.scss',
  templateUrl: './calendar-page.html',
})
export class CalendarPage {
  private readonly store: CalendarStore = inject(CalendarStore);

  protected readonly DataState: typeof DataState = DataState;
  protected readonly weekDays: readonly string[] = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];

  protected readonly editingTarget = signal<InlineEditTarget | null>(null);
  protected readonly eventToDeleteId = signal<string | null>(null);
  protected readonly isActionLoading = signal(false);

  protected readonly currentMonth = signal(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  protected readonly selectedDateKey = signal<string | null>(null);

  protected readonly currentMonthLabel = computed(() => {
    const formatted = new Intl.DateTimeFormat('cs-CZ', {
      month: 'long',
      year: 'numeric',
    }).format(this.currentMonth());
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  });

  protected readonly eventModel: WritableSignal<CalendarEventFormModel> =
    signal<CalendarEventFormModel>(EMPTY_EVENT_FORM);

  protected readonly eventForm: FieldTree<CalendarEventFormModel> = form(
    this.eventModel,
    (schema) => {
      required(schema.title, { message: 'Název události je povinný.' });
      validate(schema.title, ({ value }) =>
        value().length > 0 && value().trim().length === 0
          ? { kind: 'whitespace', message: 'Název události je povinný.' }
          : undefined
      );
      required(schema.startTime, { message: 'Začátek události je povinný.' });
      validate(schema.endTime, ({ value, valueOf }) => {
        const end = value();
        const start = valueOf(schema.startTime);
        if (end && start && new Date(end) < new Date(start)) {
          return { kind: 'invalidRange', message: 'Datum konce nemůže být před začátkem.' };
        }
        return undefined;
      });
    }
  );

  protected readonly canSaveEdit: Signal<boolean> = computed<boolean>(
    () => this.eventForm().valid() && !this.isActionLoading()
  );

  protected readonly formErrors: Signal<string[]> = computed<string[]>(() =>
    [
      ...this.eventForm.title().errors(),
      ...this.eventForm.startTime().errors(),
      ...this.eventForm.endTime().errors(),
    ]
      .map((err) => err.message)
      .filter((msg): msg is string => Boolean(msg))
  );

  protected readonly eventsState: Signal<DataState> = this.store.events.state;

  protected readonly calendarDays: Signal<CalendarGridDay[]> = computed(() => {
    const viewDate = this.currentMonth();
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
    const gridStartDate = new Date(year, month, 1 - startOffset);

    const todayKey = toDateKey(new Date());
    const days: CalendarGridDay[] = [];

    for (let i = 0; i < 42; i++) {
      const cellDate = new Date(
        gridStartDate.getFullYear(),
        gridStartDate.getMonth(),
        gridStartDate.getDate() + i
      );
      const dateKey = toDateKey(cellDate);
      days.push({
        date: cellDate,
        dateKey,
        dayNumber: cellDate.getDate(),
        isCurrentMonth: cellDate.getMonth() === month,
        isToday: dateKey === todayKey,
        events: this.store.eventsOnDate(dateKey),
      });
    }
    return days;
  });

  protected readonly groupedEvents: Signal<CalendarDayGroup[]> = computed(() => {
    const selectedKey = this.selectedDateKey();

    if (selectedKey) {
      const dayEvents = this.store.eventsOnDate(selectedKey);
      return dayEvents.length > 0 ? [{ dateLabel: selectedKey, events: dayEvents }] : [];
    }

    return this.store.eventsByStartDay().map(([dateLabel, events]) => ({ dateLabel, events }));
  });

  previousMonth(): void {
    const current = this.currentMonth();
    this.currentMonth.set(new Date(current.getFullYear(), current.getMonth() - 1, 1));
  }

  nextMonth(): void {
    const current = this.currentMonth();
    this.currentMonth.set(new Date(current.getFullYear(), current.getMonth() + 1, 1));
  }

  selectDay(day: CalendarGridDay): void {
    this.eventToDeleteId.set(null);
    this.resetInlineEditState();
    if (!day.isCurrentMonth) {
      this.currentMonth.set(new Date(day.date.getFullYear(), day.date.getMonth(), 1));
    }
    this.selectedDateKey.set(this.selectedDateKey() === day.dateKey ? null : day.dateKey);
  }

  clearDayFilter(): void {
    this.selectedDateKey.set(null);
  }

  createInlineEvent(): void {
    if (this.isActionLoading()) return;

    this.eventToDeleteId.set(null);
    this.resetInlineEditState();

    const targetDateKey = this.selectedDateKey() ?? toDateKey(new Date());

    this.isActionLoading.set(true);
    this.store
      .createEvent(targetDateKey)
      .pipe(finalize(() => this.isActionLoading.set(false)))
      .subscribe({
        next: (created) => {
          if (!this.selectedDateKey()) {
            const start = new Date(created.startTime);
            this.currentMonth.set(new Date(start.getFullYear(), start.getMonth(), 1));
          }
          this.startEdit(created, 'all', undefined, true);
        },
        error: (err: unknown) => console.error('Failed to create event:', err),
      });
  }

  protected isFieldEditing(eventId: string, field: 'title' | 'time' | 'description'): boolean {
    const target = this.editingTarget();
    return target?.eventId === eventId && (target.field === 'all' || target.field === field);
  }

  startEdit(
    event: CalendarEventResponse,
    field: InlineEditField = 'all',
    eventObj?: Event,
    isNew = false
  ): void {
    eventObj?.stopPropagation();
    this.eventToDeleteId.set(null);

    const current = this.editingTarget();
    const isSameEvent = current?.eventId === event.id;

    if (!isSameEvent) {
      this.eventForm().reset({
        title: event.title,
        description: event.description ?? '',
        startTime: toLocalDatetime(event.startTime),
        endTime: event.endTime ? toLocalDatetime(event.endTime) : '',
      });
    }

    this.editingTarget.set({
      eventId: event.id,
      field,
      isNew: isSameEvent ? current.isNew : isNew,
    });
  }

  cancelInlineEdit(eventObj?: Event): void {
    eventObj?.stopPropagation();
    const target = this.editingTarget();
    if (!target || this.isActionLoading()) return;

    if (!target.isNew) {
      this.resetInlineEditState();
      return;
    }

    this.isActionLoading.set(true);
    this.store
      .deleteEvent(target.eventId)
      .pipe(finalize(() => this.isActionLoading.set(false)))
      .subscribe({
        next: () => this.resetInlineEditState(),
        error: (err: unknown) => console.error('Failed to discard new event:', err),
      });
  }

  saveInlineEdit(eventObj?: Event): void {
    eventObj?.preventDefault();
    eventObj?.stopPropagation();

    const target = this.editingTarget();
    if (!target || !this.canSaveEdit()) return;

    const model = this.eventModel();
    const request: UpdateCalendarEventRequest = {
      title: model.title.trim(),
      description: model.description.trim() || null,
      startTime: new Date(model.startTime).toISOString(),
      endTime: model.endTime ? new Date(model.endTime).toISOString() : null,
    };

    this.isActionLoading.set(true);
    this.store
      .updateEvent(target.eventId, request)
      .pipe(finalize(() => this.isActionLoading.set(false)))
      .subscribe({
        next: () => this.resetInlineEditState(),
        error: (err: unknown) => console.error('Failed to update event:', err),
      });
  }

  private resetInlineEditState(): void {
    this.editingTarget.set(null);
    this.eventForm().reset(EMPTY_EVENT_FORM);
  }

  openDeleteConfirm(eventObj: Event, id: string): void {
    eventObj.stopPropagation();
    eventObj.preventDefault();

    this.resetInlineEditState();
    this.eventToDeleteId.set(id);
  }

  cancelDelete(eventObj?: Event): void {
    eventObj?.stopPropagation();
    this.eventToDeleteId.set(null);
  }

  confirmDelete(eventObj?: Event): void {
    eventObj?.stopPropagation();
    const id = this.eventToDeleteId();
    if (!id || this.isActionLoading()) return;

    this.isActionLoading.set(true);
    this.store
      .deleteEvent(id)
      .pipe(finalize(() => this.isActionLoading.set(false)))
      .subscribe({
        next: () => this.eventToDeleteId.set(null),
        error: (err: unknown) => console.error('Failed to delete event:', err),
      });
  }

  reloadEvents(): void {
    this.store.reload();
  }

  protected isOwnEvent(event: CalendarEventResponse): boolean {
    return this.store.isOwnEvent(event);
  }
}
