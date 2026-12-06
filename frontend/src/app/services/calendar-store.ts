// Author: Mykola Bondar (xbondam00)

import { HttpResourceRef } from '@angular/common/http';
import { computed, inject, Service, Signal } from '@angular/core';
import { Observable, tap, throwError } from 'rxjs';
import { CalendarEventResponse, UpdateCalendarEventRequest } from '../models/calendar.model';
import { toDateKey } from '../utils/calendar-date.util';
import { ResourceView, toResourceView } from '../utils/data-state.util';
import { AuthService } from './auth-service';
import { CalendarService } from './calendar-service';

const NEW_EVENT_TITLE = 'Nová událost';
const NEW_EVENT_TIME = '12:00';

@Service({ autoProvided: false })
export class CalendarStore {
  private readonly calendarService: CalendarService = inject(CalendarService);
  private readonly authService: AuthService = inject(AuthService);

  private readonly eventsResource: HttpResourceRef<CalendarEventResponse[]> =
    this.calendarService.getCalendarEvents();

  public readonly events: ResourceView<CalendarEventResponse[]> = toResourceView(this.eventsResource, []);

  public readonly currentUserId: Signal<string | null> = computed<string | null>(() =>
    this.authService.isUserLoggedIn() ? this.authService.user().id : null
  );

  public readonly eventsByStartDay: Signal<[string, CalendarEventResponse[]][]> = computed(() => {
    const groups = new Map<string, CalendarEventResponse[]>();
    for (const event of this.events.value()) {
      const dateKey = toDateKey(new Date(event.startTime));
      const group = groups.get(dateKey);
      if (group) {
        group.push(event);
      } else {
        groups.set(dateKey, [event]);
      }
    }
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  });

  public eventsOnDate(dateKey: string): CalendarEventResponse[] {
    return this.events.value().filter((event) => this.occursOnDate(event, dateKey));
  }

  public isOwnEvent(event: CalendarEventResponse): boolean {
    return event.createdById === this.currentUserId();
  }

  public reload(): void {
    this.eventsResource.reload();
  }

  public createEvent(dateKey: string): Observable<CalendarEventResponse> {
    const createById = this.currentUserId();
    if (!createById) return throwError(() => new Error('User is not logged in.'));

    return this.calendarService
      .createCalendarEvent({
        createById,
        title: NEW_EVENT_TITLE,
        description: null,
        startTime: new Date(`${dateKey}T${NEW_EVENT_TIME}`).toISOString(),
        endTime: null,
      })
      .pipe(tap((created) => this.applyChange((events) => [...events, created])));
  }

  public updateEvent(eventId: string, request: UpdateCalendarEventRequest): Observable<CalendarEventResponse> {
    return this.calendarService
      .updateCalendarEvent(eventId, request)
      .pipe(
        tap((updated) =>
          this.applyChange((events) => events.map((e) => (e.id === updated.id ? updated : e)))
        )
      );
  }

  public deleteEvent(eventId: string): Observable<void> {
    return this.calendarService
      .deleteCalendarEvent(eventId)
      .pipe(tap(() => this.applyChange((events) => events.filter((e) => e.id !== eventId))));
  }

  private applyChange(change: (events: CalendarEventResponse[]) => CalendarEventResponse[]): void {
    if (!this.eventsResource.hasValue()) {
      this.eventsResource.reload();
      return;
    }
    this.eventsResource.update((events) =>
      change(events).sort((a, b) => a.startTime.localeCompare(b.startTime))
    );
  }

  private occursOnDate(event: CalendarEventResponse, dateKey: string): boolean {
    const startKey = toDateKey(new Date(event.startTime));
    const endKey = event.endTime ? toDateKey(new Date(event.endTime)) : startKey;
    return dateKey >= startKey && dateKey <= (endKey >= startKey ? endKey : startKey);
  }
}
