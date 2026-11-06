// Author: Mykola Bondar (xbondam00)

import { DatePipe } from '@angular/common';
import { HttpResourceRef } from '@angular/common/http';
import { ChangeDetectorRef, Component, computed, inject, signal, Signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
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
  private readonly cdr: ChangeDetectorRef = inject(ChangeDetectorRef);
  protected readonly DataState: typeof DataState = DataState;
  protected readonly isAddEventPanelOpen = signal<boolean>(false);
  protected readonly editingEventId = signal<string | null>(null);
  protected readonly panelTitle = computed(() => this.editingEventId() ? 'Upravit událost' : 'Přidat událost');
  protected readonly eventToDeleteId = signal<string | null>(null);
  protected readonly isDeleteActionLoading = signal<boolean>(false);

  protected readonly eventForm = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl<string | null>(null),
    startTime: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    endTime: new FormControl<string | null>(null),
  }, { validators: dateRangeValidator });

  protected readonly eventsResource: HttpResourceRef<CalendarEventResponse[]> =
    this.calendarService.getCalendarEvents();

  protected readonly events: Signal<CalendarEventResponse[]> = computed<CalendarEventResponse[]>(() =>
    this.eventsResource.value()
  );

  protected readonly eventsState: Signal<DataState> = computed<DataState>(() => {
    if (this.events().length > 0) return DataState.Success;
    if (this.eventsResource.status() === 'idle' || this.eventsResource.isLoading()) return DataState.Loading;
    if (this.eventsResource.error()) return DataState.Error;
    return DataState.Empty;
  });

  protected readonly groupedEvents: Signal<CalendarDayGroup[]> = computed<CalendarDayGroup[]>(() => {
    const list = this.events();
    if (list.length === 0) return [];

    const groupsMap = new Map<string, CalendarEventResponse[]>();

    for (const event of list) {
      const dateKey = event.startTime.split('T')[0];
      const existing = groupsMap.get(dateKey);

      if (existing) existing.push(event);
      else groupsMap.set(dateKey, [event]);
    }
    return Array.from(groupsMap, ([dateLabel, events]) => ({ dateLabel, events }));
  });

  openAddPanel(): void {
    this.editingEventId.set(null);
    this.eventForm.reset();
    this.isAddEventPanelOpen.set(true);
  }

  startEdit(event: CalendarEventResponse): void {
    this.editingEventId.set(event.id);

    const toLocalDatetime = (dateString: string) => {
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

  openDeleteConfirm(eventObj: any, id: string): void {
    if (eventObj) {
      eventObj.stopPropagation();
      eventObj.preventDefault();
    }

    this.isAddEventPanelOpen.set(false);
    this.editingEventId.set(null);
    this.eventForm.reset();

    this.eventToDeleteId.set(id);

    this.cdr.detectChanges();
  }

  cancelDelete(): void {
    this.eventToDeleteId.set(null);
  }

  confirmDelete(): void {
    const id = this.eventToDeleteId();
    if (!id) return;

    this.isDeleteActionLoading.set(true);

    this.calendarService.deleteCalendarEvent(id).subscribe({
      next: () => {
        this.reloadEvents();
        this.eventToDeleteId.set(null);
        this.isDeleteActionLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to delete event:', err);
        alert('Nepodařilo se smazat událost. Zkuste to prosím znovu.');
        this.isDeleteActionLoading.set(false);
      }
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
      error: (err) => {
        console.error('API Error:', err);
        alert('Chyba při ukládání.');
      },
    });
  }

  reloadEvents(): void {
    this.eventsResource.reload();
  }
}
