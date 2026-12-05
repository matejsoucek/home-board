// Author: Mykola Bondar (xbondam00)

import { DatePipe } from '@angular/common';
import { HttpResourceRef } from '@angular/common/http';
import { Component, computed, inject, signal, Signal, WritableSignal } from '@angular/core';
import { FieldTree, form, FormField, FormRoot, required, validate } from '@angular/forms/signals';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { DataState } from '../../enums/data-state.model';
import { CalendarEventResponse, CreateCalendarEventRequest, UpdateCalendarEventRequest} from '../../models/calendar.model';
import { EventTimeRangePipe } from '../../pipes/event-time-range.pipe';
import { AuthService } from '../../services/auth-service';
import { CalendarService } from '../../services/calendar-service';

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
    EventTimeRangePipe
  ],
  selector: 'app-calendar-page',
  styleUrl: './calendar-page.scss',
  templateUrl: './calendar-page.html',
})
export class CalendarPage {
  private readonly calendarService: CalendarService = inject(CalendarService);
  private readonly authService: AuthService = inject(AuthService);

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

  protected readonly eventsResource: HttpResourceRef<CalendarEventResponse[]> =
    this.calendarService.getCalendarEvents();

  protected readonly events: Signal<CalendarEventResponse[]> = computed(
    () => this.eventsResource.value() ?? []
  );

  protected readonly eventsState: Signal<DataState> = computed(() => {
    if (this.events().length > 0) return DataState.Success;
    if (this.eventsResource.status() === 'idle' || this.eventsResource.isLoading()) {
      return DataState.Loading;
    }
    if (this.eventsResource.error()) return DataState.Error;
    return DataState.Empty;
  });

  protected readonly calendarDays: Signal<CalendarGridDay[]> = computed(() => {
    const viewDate = this.currentMonth();
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
    const gridStartDate = new Date(year, month, 1 - startOffset);

    const todayKey = this.toDateKey(new Date());
    const allEvents = this.events();
    const days: CalendarGridDay[] = [];

    for (let i = 0; i < 42; i++) {
      const cellDate = new Date(
        gridStartDate.getFullYear(),
        gridStartDate.getMonth(),
        gridStartDate.getDate() + i
      );
      const dateKey = this.toDateKey(cellDate);
      days.push({
        date: cellDate,
        dateKey,
        dayNumber: cellDate.getDate(),
        isCurrentMonth: cellDate.getMonth() === month,
        isToday: dateKey === todayKey,
        events: allEvents.filter((e) => this.occursOnDate(e, dateKey)),
      });
    }
    return days;
  });

  protected readonly groupedEvents: Signal<CalendarDayGroup[]> = computed(() => {
    const selectedKey = this.selectedDateKey();

    if (selectedKey) {
      const dayEvents = this.events().filter((e) => this.occursOnDate(e, selectedKey));
      if (dayEvents.length === 0) return [];
      return [{ dateLabel: selectedKey, events: dayEvents }];
    }

    const startDayMap = new Map<string, CalendarEventResponse[]>();
    for (const event of this.events()) {
      const dateKey = this.toDateKey(new Date(event.startTime));
      const existing = startDayMap.get(dateKey);
      if (existing) {
        existing.push(event);
      } else {
        startDayMap.set(dateKey, [event]);
      }
    }

    const entries = Array.from(startDayMap.entries());
    entries.sort((a, b) => a[0].localeCompare(b[0]));
    return entries.map(([dateLabel, events]) => ({ dateLabel, events }));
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

  createInlineEvent(): void {
    const currentUser = this.authService.user();
    if (!currentUser || this.isActionLoading()) return;

    this.eventToDeleteId.set(null);
    this.resetInlineEditState();

    const targetDateKey = this.selectedDateKey() ?? this.toDateKey(new Date());
    const startDate = new Date(`${targetDateKey}T12:00`);

    const request: CreateCalendarEventRequest = {
      createById: currentUser.id,
      title: 'Nová událost',
      description: null,
      startTime: startDate.toISOString(),
      endTime: null,
    };

    this.isActionLoading.set(true);

    this.calendarService.createCalendarEvent(request).subscribe({
      next: (createdEvent) => {
        this.eventsResource.update((events) =>
          [...events, createdEvent].sort((a, b) => a.startTime.localeCompare(b.startTime))
        );

        if (!this.selectedDateKey()) {
          this.currentMonth.set(new Date(startDate.getFullYear(), startDate.getMonth(), 1));
        }

        this.isActionLoading.set(false);
        this.startEdit(createdEvent, 'all', undefined, true);
      },
      error: (err: unknown) => {
        console.error('Failed to create event:', err);
        this.isActionLoading.set(false);
      },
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
        startTime: this.toLocalDatetime(event.startTime),
        endTime: event.endTime ? this.toLocalDatetime(event.endTime) : '',
      });
    }

    this.editingTarget.set({
      eventId: event.id,
      field,
      isNew: isSameEvent ? current.isNew : isNew,
    });
  }

  private resetInlineEditState(): void {
    this.editingTarget.set(null);
    this.eventForm().reset(EMPTY_EVENT_FORM);
  }

  cancelInlineEdit(eventObj?: Event): void {
    eventObj?.stopPropagation();
    const target = this.editingTarget();
    if (!target || this.isActionLoading()) return;

    if (target.isNew) {
      this.isActionLoading.set(true);
      this.calendarService.deleteCalendarEvent(target.eventId).subscribe({
        next: () => {
          this.eventsResource.update((events) => events.filter((e) => e.id !== target.eventId));
          this.isActionLoading.set(false);
          this.resetInlineEditState();
        },
        error: (err: unknown) => {
          console.error('Failed to discard new event:', err);
          this.isActionLoading.set(false);
        },
      });
      return;
    }

    this.resetInlineEditState();
  }

  saveInlineEdit(event: CalendarEventResponse, eventObj?: Event): void {
    eventObj?.preventDefault();
    eventObj?.stopPropagation();

    const target = this.editingTarget();
    if (!target || !this.canSaveEdit()) return;

    const model = this.eventModel();
    const startDate = new Date(model.startTime);
    const endDate = model.endTime ? new Date(model.endTime) : null;

    const request: UpdateCalendarEventRequest = {
      createById: event.createdById,
      title: model.title.trim(),
      description: model.description.trim() || null,
      startTime: startDate.toISOString(),
      endTime: endDate ? endDate.toISOString() : null,
    };

    this.isActionLoading.set(true);

    this.calendarService.updateCalendarEvent(target.eventId, request).subscribe({
      next: () => {
        this.eventsResource.update((events) =>
          events
            .map((e) =>
              e.id === target.eventId
                ? {
                  ...e,
                  title: request.title,
                  description: request.description,
                  startTime: request.startTime,
                  endTime: request.endTime,
                }
                : e
            )
            .sort((a, b) => a.startTime.localeCompare(b.startTime))
        );
        this.isActionLoading.set(false);
        this.resetInlineEditState();
      },
      error: (err: unknown) => {
        console.error('Failed to update event:', err);
        this.isActionLoading.set(false);
      },
    });
  }

  openDeleteConfirm(eventObj: Event, id: string): void {
    eventObj.stopPropagation();
    eventObj.preventDefault();

    this.resetInlineEditState();
    this.eventToDeleteId.set(id);
  }

  clearDayFilter(): void {
    this.selectedDateKey.set(null);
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

    this.calendarService.deleteCalendarEvent(id).subscribe({
      next: () => {
        this.reloadEvents();
        this.eventToDeleteId.set(null);
        this.isActionLoading.set(false);
      },
      error: (err: unknown) => {
        console.error('Failed to delete event:', err);
        this.isActionLoading.set(false);
      },
    });
  }

  reloadEvents(): void {
    this.eventsResource.reload();
  }

  protected isOwnEvent(event: CalendarEventResponse): boolean {
    return event.createdById === this.authService.user()?.id;
  }

  private occursOnDate(event: CalendarEventResponse, dateKey: string): boolean {
    const startKey = this.toDateKey(new Date(event.startTime));
    const endKey = event.endTime ? this.toDateKey(new Date(event.endTime)) : startKey;
    return dateKey >= startKey && dateKey <= (endKey >= startKey ? endKey : startKey);
  }

  private toDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private toLocalDatetime(dateString: string): string {
    const d = new Date(dateString);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }
}
