// Author: Mykola Bondar (xbondam00)

import { DatePipe } from '@angular/common';
import { HttpResourceRef } from '@angular/common/http';
import { afterNextRender, Component, computed, inject, Injector, signal, Signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { DataState } from '../../enums/data-state.model';
import { CalendarEventResponse, CreateCalendarEventRequest } from '../../models/calendar.model';
import { CalendarService } from '../../services/calendar-service';
import { AuthService } from '../../services/auth-service';
import { dateRangeValidator } from '../../validators/date-range.validator';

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
@Component({
  imports: [
    HlmButtonImports,
    HlmSeparatorImports,
    HlmInputImports,
    HlmLabelImports,
    ReactiveFormsModule,
    DatePipe,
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

  protected readonly newlyCreatedEventId = signal<string | null>(null);
  protected readonly isCreateActionLoading = signal(false);
  protected readonly editingEventId = signal<string | null>(null);
  protected readonly editingField = signal<InlineEditField | null>(null);
  protected readonly editError = signal<string | null>(null);
  protected readonly isEditSaving = signal(false);
  private readonly injector = inject(Injector);
  protected readonly eventToDeleteId = signal<string | null>(null);
  protected readonly isDeleteActionLoading = signal(false);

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

  protected readonly eventForm = new FormGroup(
    {
      title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      description: new FormControl<string | null>(null),
      startTime: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      endTime: new FormControl<string | null>(null),
    },
    { validators: dateRangeValidator }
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

  private readonly eventsByDateMap = computed(() => {
    const map = new Map<string, CalendarEventResponse[]>();
    for (const event of this.events()) {
      const start = new Date(event.startTime);
      const end = event.endTime ? new Date(event.endTime) : start;

      const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
      const lastDay = endDay >= startDay ? endDay : startDay;

      const current = new Date(startDay);
      let safetyLimit = 0;

      while (current <= lastDay && safetyLimit < 366) {
        const dateKey = this.toDateKey(current);
        const existing = map.get(dateKey);
        if (existing) {
          existing.push(event);
        } else {
          map.set(dateKey, [event]);
        }
        current.setDate(current.getDate() + 1);
        safetyLimit++;
      }
    }
    return map;
  });

  protected readonly calendarDays: Signal<CalendarGridDay[]> = computed(() => {
    const viewDate = this.currentMonth();
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
    const gridStartDate = new Date(year, month, 1 - startOffset);

    const todayKey = this.toDateKey(new Date());
    const map = this.eventsByDateMap();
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
        events: map.get(dateKey) ?? [],
      });
    }

    return days;
  });

  protected readonly groupedEvents: Signal<CalendarDayGroup[]> = computed(() => {
    const selectedKey = this.selectedDateKey();

    if (selectedKey) {
      const dayEvents = this.eventsByDateMap().get(selectedKey);
      if (!dayEvents || dayEvents.length === 0) return [];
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
    if (this.selectedDateKey() === day.dateKey) {
      this.selectedDateKey.set(null);
    } else {
      this.selectedDateKey.set(day.dateKey);
    }
  }

  createInlineEvent(): void {
    const currentUser = this.authService.user();
    if (!currentUser || this.isCreateActionLoading()) return;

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

    this.isCreateActionLoading.set(true);

    this.calendarService.createCalendarEvent(request).subscribe({
      next: (createdEvent) => {
        this.eventsResource.update((events) =>
          [...events, createdEvent].sort((a, b) => a.startTime.localeCompare(b.startTime))
        );

        if (!this.selectedDateKey()) {
          this.currentMonth.set(new Date(startDate.getFullYear(), startDate.getMonth(), 1));
        }

        this.newlyCreatedEventId.set(createdEvent.id);
        this.isCreateActionLoading.set(false);
        this.startEdit(createdEvent, 'all', undefined, true);
      },
      error: (err: unknown) => {
        console.error('Failed to create event:', err);
        this.isCreateActionLoading.set(false);
      },
    });
  }

  protected isFieldEditing(eventId: string, field: 'title' | 'time' | 'description'): boolean {
    if (this.editingEventId() !== eventId) return false;
    const activeField = this.editingField();
    return activeField === 'all' || activeField === field;
  }

  startEdit(
    event: CalendarEventResponse,
    field: InlineEditField = 'all',
    eventObj?: Event,
    selectText = false
  ): void {
    eventObj?.stopPropagation();
    this.eventToDeleteId.set(null);
    this.editError.set(null);

    if (this.editingEventId() !== event.id) {
      if (this.newlyCreatedEventId() !== event.id) {
        this.newlyCreatedEventId.set(null);
      }
      this.editingEventId.set(event.id);
      this.eventForm.patchValue({
        title: event.title,
        description: event.description ?? '',
        startTime: this.toLocalDatetime(event.startTime),
        endTime: event.endTime ? this.toLocalDatetime(event.endTime) : null,
      });
    }

    this.editingField.set(field);
    this.focusInlineInput(selectText);
  }

  private resetInlineEditState(): void {
    this.editingEventId.set(null);
    this.editingField.set(null);
    this.newlyCreatedEventId.set(null);
    this.editError.set(null);
    this.eventForm.reset();
  }

  cancelInlineEdit(eventObj?: Event): void {
    eventObj?.stopPropagation();
    if (this.isEditSaving()) return;

    const newId = this.newlyCreatedEventId();
    if (newId && this.editingEventId() === newId) {
      this.isEditSaving.set(true);
      this.calendarService.deleteCalendarEvent(newId).subscribe({
        next: () => {
          this.eventsResource.update((events) => events.filter((e) => e.id !== newId));
          this.resetInlineEditState();
          this.isEditSaving.set(false);
        },
        error: (err: unknown) => {
          console.error('Failed to discard new event:', err);
          this.editError.set('Nepodařilo se zrušit novou událost.');
          this.isEditSaving.set(false);
        },
      });
      return;
    }

    this.resetInlineEditState();
  }

  saveInlineEdit(eventObj?: Event): void {
    this.editError.set(null);
    eventObj?.stopPropagation();
    if (this.eventForm.invalid || this.isEditSaving()) return;

    const editId = this.editingEventId();
    const currentUser = this.authService.user();
    if (!editId || !currentUser) return;

    const formValues = this.eventForm.getRawValue();
    const trimmedTitle = formValues.title.trim();
    if (!trimmedTitle) return;

    const request: CreateCalendarEventRequest = {
      createById: currentUser.id,
      title: trimmedTitle,
      description: formValues.description?.trim() || null,
      startTime: new Date(formValues.startTime).toISOString(),
      endTime: formValues.endTime ? new Date(formValues.endTime).toISOString() : null,
    };

    this.isEditSaving.set(true);

    this.calendarService.updateCalendarEvent(editId, request).subscribe({
      next: () => {
        this.reloadEvents();
        this.resetInlineEditState();
        this.isEditSaving.set(false);
      },
      error: (err: unknown) => {
        console.error('Failed to update event:', err);
        this.editError.set('Nepodařilo se uložit změny. Zkuste to prosím znovu.');
        this.isEditSaving.set(false);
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
    if (!id) return;

    this.isDeleteActionLoading.set(true);

    this.calendarService.deleteCalendarEvent(id).subscribe({
      next: () => {
        this.reloadEvents();
        this.eventToDeleteId.set(null);
        this.isDeleteActionLoading.set(false);
      },
      error: (err: unknown) => {
        console.error('Failed to delete event:', err);
        this.isDeleteActionLoading.set(false);
      },
    });
  }

  reloadEvents(): void {
    this.eventsResource.reload();
  }

  protected isOwnEvent(event: CalendarEventResponse): boolean {
    return event.createdById === this.authService.user()?.id;
  }

  protected formatEventTime(event: CalendarEventResponse, groupDateKey: string): string {
    const start = new Date(event.startTime);
    const startKey = this.toDateKey(start);
    const startTime = this.formatTime(start);

    if (!event.endTime) {
      return startTime;
    }

    const end = new Date(event.endTime);
    const endKey = this.toDateKey(end);
    const endTime = this.formatTime(end);

    if (startKey === endKey) {
      return `${startTime} – ${endTime}`;
    }

    const includeYear = start.getFullYear() !== end.getFullYear();
    const endLabel = `${this.formatShortDate(end, includeYear)} ${endTime}`;

    if (groupDateKey === startKey) {
      return `${startTime} – ${endLabel}`;
    }

    const startLabel = `${this.formatShortDate(start, includeYear)} ${startTime}`;
    return `${startLabel} – ${endLabel}`;
  }

  private formatTime(date: Date): string {
    return new Intl.DateTimeFormat('cs-CZ', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  private formatShortDate(date: Date, includeYear: boolean): string {
    return new Intl.DateTimeFormat('cs-CZ', {
      day: 'numeric',
      month: 'numeric',
      ...(includeYear ? { year: 'numeric' } : {}),
    }).format(date);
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

  private focusInlineInput(selectText = false): void {
    afterNextRender(
      () => {
        const el = document.querySelector<HTMLInputElement>('[data-inline-focus="true"]');
        if (!el) return;
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        el.focus();
        if (selectText) {
          el.select();
        }
      },
      { injector: this.injector }
    );
  }
}
