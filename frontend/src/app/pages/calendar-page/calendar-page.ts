// Author: Mykola Bondar (xbondam00)

import { DatePipe } from '@angular/common';
import { HttpResourceRef } from '@angular/common/http';
import { Component, computed, inject, signal, Signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { DataState } from '../../enums/data-state.model';
import { CalendarEventResponse, CreateCalendarEventRequest } from '../../models/calendar.model';
import { CalendarService } from '../../services/calendar-service';
import { AuthService } from '../../services/auth-service';

const dateRangeValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const start = control.get('startTime')?.value;
  const end = control.get('endTime')?.value;

  if (start && end) {
    if (new Date(start) >= new Date(end)) {
      return { invalidRange: true };
    }
  }
  return null;
};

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
  protected readonly DataState: typeof DataState = DataState;
  protected readonly isAddEventPanelOpen = signal<boolean>(false);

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

  protected onSubmitEvent(): void {
    if (this.eventForm.invalid) return;

    const currentUser = this.authService.user();
    if (!currentUser) {
      console.error('Uživatel není přihlášen.');
      return;
    }

    const formValues = this.eventForm.getRawValue();

    const request: CreateCalendarEventRequest = {
      createById: currentUser.id,
      title: formValues.title,
      description: formValues.description,
      startTime: new Date(formValues.startTime).toISOString(),
      endTime: formValues.endTime ? new Date(formValues.endTime).toISOString() : null,
    };

    this.calendarService.createCalendarEvent(request).subscribe({
      next: () => {
        this.reloadEvents();
        this.isAddEventPanelOpen.set(false);
        this.eventForm.reset();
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
