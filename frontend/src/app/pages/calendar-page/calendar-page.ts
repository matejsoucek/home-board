// Author: Mykola Bondar (xbondam00)

import { DatePipe } from '@angular/common';
import { HttpResourceRef } from '@angular/common/http';
import { Component, computed, inject, signal, Signal } from '@angular/core';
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

  protected readonly isAddEventPanelOpen = signal(false);
  protected readonly editingEventId = signal<string | null>(null);
  protected readonly panelTitle = computed(() =>
    this.editingEventId() ? 'Upravit událost' : 'Přidat událost'
  );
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
    if (this.eventsResource.status() === 'idle' || this.eventsResource.isLoading()) {
      return DataState.Loading;
    }
    if (this.eventsResource.error()) return DataState.Error;
    if (this.events().length > 0) return DataState.Success;
    return DataState.Empty;
  });

  private readonly eventsByDateMap = computed(() => {
    const map = new Map<string, CalendarEventResponse[]>();
    for (const event of this.events()) {
      const dateKey = this.toDateKey(new Date(event.startTime));
      const existing = map.get(dateKey);
      if (existing) {
        existing.push(event);
      } else {
        map.set(dateKey, [event]);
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
    const map = this.eventsByDateMap();

    if (selectedKey) {
      const dayEvents = map.get(selectedKey);
      if (!dayEvents || dayEvents.length === 0) return [];
      return [{ dateLabel: selectedKey, events: dayEvents }];
    }

    const entries: [string, CalendarEventResponse[]][] = Array.from(map.entries());
    entries.sort((a, b) => a[0].localeCompare(b[0]));
    return entries.map((entry) => ({
      dateLabel: entry[0],
      events: entry[1],
    }));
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
    if (!day.isCurrentMonth) {
      this.currentMonth.set(new Date(day.date.getFullYear(), day.date.getMonth(), 1));
    }
    if (this.selectedDateKey() === day.dateKey) {
      this.selectedDateKey.set(null);
    } else {
      this.selectedDateKey.set(day.dateKey);
    }
  }

  clearDayFilter(): void {
    this.selectedDateKey.set(null);
  }

  openAddPanel(): void {
    this.eventToDeleteId.set(null);
    this.editingEventId.set(null);
    this.eventForm.reset();

    const selectedKey = this.selectedDateKey();
    if (selectedKey) {
      this.eventForm.patchValue({
        startTime: `${selectedKey}T12:00`,
      });
    }

    this.isAddEventPanelOpen.set(true);
  }

  startEdit(event: CalendarEventResponse): void {
    this.eventToDeleteId.set(null);
    this.editingEventId.set(event.id);

    const toLocalDatetime = (dateString: string): string => {
      const d = new Date(dateString);
      return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    };

    this.eventForm.patchValue({
      title: event.title,
      description: event.description,
      startTime: toLocalDatetime(event.startTime),
      endTime: event.endTime ? toLocalDatetime(event.endTime) : null,
    });

    this.isAddEventPanelOpen.set(true);
  }

  openDeleteConfirm(eventObj: Event, id: string): void {
    eventObj.stopPropagation();
    eventObj.preventDefault();

    this.isAddEventPanelOpen.set(false);
    this.editingEventId.set(null);
    this.eventForm.reset();
    this.eventToDeleteId.set(id);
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
        alert('Nepodařilo se smazat událost. Zkuste to prosím znovu.');
        this.isDeleteActionLoading.set(false);
      },
    });
  }

  protected onSubmitEvent(): void {
    if (this.eventForm.invalid) return;

    const currentUser = this.authService.user();
    if (!currentUser) return;

    const formValues = this.eventForm.getRawValue();

    const request: CreateCalendarEventRequest = {
      createById: currentUser.id,
      title: formValues.title,
      description: formValues.description,
      startTime: new Date(formValues.startTime).toISOString(),
      endTime: formValues.endTime ? new Date(formValues.endTime).toISOString() : null,
    };

    const editId = this.editingEventId();
    const request$ = editId
      ? this.calendarService.updateCalendarEvent(editId, request)
      : this.calendarService.createCalendarEvent(request);

    request$.subscribe({
      next: () => {
        this.reloadEvents();
        this.isAddEventPanelOpen.set(false);
        this.eventForm.reset();
        this.editingEventId.set(null);
      },
      error: (err: unknown) => {
        console.error('API Error:', err);
        alert('Chyba při ukládání.');
      },
    });
  }

  reloadEvents(): void {
    this.eventsResource.reload();
  }

  private toDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
