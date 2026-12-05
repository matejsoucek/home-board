// Author: Mykola Bondar (xbondam00)

import { DatePipe } from '@angular/common';
import { HttpResourceRef } from '@angular/common/http';
import { Component, computed, inject, signal, Signal, ElementRef, effect, viewChild, untracked } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { DataState } from '../../enums/data-state.model';
import { CalendarEventResponse, CreateCalendarEventRequest, UpdateCalendarEventRequest} from '../../models/calendar.model';
import { CalendarService } from '../../services/calendar-service';
import { AuthService } from '../../services/auth-service';
import { dateRangeValidator } from '../../validators/date-range.validator';
import { EventTimeRangePipe } from '../../pipes/event-time-range.pipe';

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
interface InlineEditState {
  eventId: string;
  field: InlineEditField;
  isNew: boolean;
  saving: boolean;
  error: string | null;
}

@Component({
  imports: [
    HlmButtonImports,
    HlmSeparatorImports,
    HlmInputImports,
    HlmLabelImports,
    ReactiveFormsModule,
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

  protected readonly editState = signal<InlineEditState | null>(null);
  protected readonly isCreateActionLoading = signal(false);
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

  private readonly inlineInput = viewChild<ElementRef<HTMLInputElement>>('inlineInput');

  constructor() {
    effect(() => {
      const el = this.inlineInput()?.nativeElement;
      if (!el) return;

      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      el.focus();

      if (untracked(() => this.editState()?.isNew)) {
        el.select();
      }
    });
  }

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

        this.isCreateActionLoading.set(false);
        this.startEdit(createdEvent, 'all');
        this.isCreateActionLoading.set(false);
        this.startEdit(createdEvent, 'all');
        this.editState.update((state) => (state ? { ...state, isNew: true } : null));
      },
      error: (err: unknown) => {
        console.error('Failed to create event:', err);
        this.isCreateActionLoading.set(false);
      },
    });
  }

  protected isFieldEditing(eventId: string, field: 'title' | 'time' | 'description'): boolean {
    const state = this.editState();
    return state?.eventId === eventId && (state.field === 'all' || state.field === field);
  }

  startEdit(
    event: CalendarEventResponse,
    field: InlineEditField = 'all',
    eventObj?: Event
  ): void {
    eventObj?.stopPropagation();
    this.eventToDeleteId.set(null);

    const current = this.editState();
    const isSameEvent = current?.eventId === event.id;

    if (!isSameEvent) {
      this.eventForm.patchValue({
        title: event.title,
        description: event.description ?? '',
        startTime: this.toLocalDatetime(event.startTime),
        endTime: event.endTime ? this.toLocalDatetime(event.endTime) : null,
      });
    }

    this.editState.set({
      eventId: event.id,
      field,
      isNew: isSameEvent ? current.isNew : false,
      saving: false,
      error: null,
    });
  }

  private resetInlineEditState(): void {
    this.editState.set(null);
    this.eventForm.reset();
  }

  cancelInlineEdit(eventObj?: Event): void {
    eventObj?.stopPropagation();
    const state = this.editState();
    if (!state || state.saving) return;

    if (state.isNew) {
      this.editState.set({ ...state, saving: true, error: null });
      this.calendarService.deleteCalendarEvent(state.eventId).subscribe({
        next: () => {
          this.eventsResource.update((events) => events.filter((e) => e.id !== state.eventId));
          this.resetInlineEditState();
        },
        error: (err: unknown) => {
          console.error('Failed to discard new event:', err);
          this.editState.update((s) =>
            s ? { ...s, saving: false, error: 'Nepodařilo se zrušit novou událost.' } : null
          );
        },
      });
      return;
    }

    this.resetInlineEditState();
  }

  saveInlineEdit(event: CalendarEventResponse, eventObj?: Event): void {
    eventObj?.stopPropagation();
    const state = this.editState();
    if (!state || state.saving) return;

    const raw = this.eventForm.getRawValue();
    const title = (raw.title ?? '').trim();

    if (!title) {
      this.editState.update((s) => (s ? { ...s, error: 'Název události je povinný.' } : null));
      return;
    }

    if (!raw.startTime) {
      this.editState.update((s) => (s ? { ...s, error: 'Začátek události je povinný.' } : null));
      return;
    }

    const startDate = new Date(raw.startTime);
    const endDate = raw.endTime ? new Date(raw.endTime) : null;

    if (endDate && endDate < startDate) {
      this.editState.update((s) =>
        s ? { ...s, error: 'Konec události nemůže být před začátkem.' } : null
      );
      return;
    }

    const request: UpdateCalendarEventRequest = {
      createById: event.createdById,
      title,
      description: raw.description?.trim() ? raw.description.trim() : null,
      startTime: startDate.toISOString(),
      endTime: endDate ? endDate.toISOString() : null,
    };

    this.editState.update((s) => (s ? { ...s, saving: true, error: null } : null));

    this.calendarService.updateCalendarEvent(state.eventId, request).subscribe({
      next: () => {
        this.eventsResource.update((events) =>
          events
            .map((e) =>
              e.id === state.eventId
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
        this.resetInlineEditState();
      },
      error: (err: unknown) => {
        console.error('Failed to update event:', err);
        this.editState.update((s) =>
          s ? { ...s, saving: false, error: 'Nepodařilo se uložit změny.' } : null
        );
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
