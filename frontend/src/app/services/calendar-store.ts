// Author: Mykola Bondar (xbondam00)

import { HttpResourceRef } from '@angular/common/http';
import { computed, inject, Service, Signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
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

  public async createEvent(dateKey: string): Promise<CalendarEventResponse | null> {
    const createById = this.currentUserId();
    if (!createById) return null;

    try {
      const created = await firstValueFrom(
        this.calendarService.createCalendarEvent({
          createById,
          title: NEW_EVENT_TITLE,
          description: null,
          startTime: new Date(`${dateKey}T${NEW_EVENT_TIME}`).toISOString(),
          endTime: null,
        })
      );
      this.applyChange((events) => [...events, created]);
      return created;
    } catch (err: unknown) {
      console.error('Failed to create event:', err);
      return null;
    }
  }

  public async updateEvent(eventId: string, request: UpdateCalendarEventRequest): Promise<boolean> {
    try {
      const updated = await firstValueFrom(this.calendarService.updateCalendarEvent(eventId, request));
      this.applyChange((events) => events.map((e) => (e.id === updated.id ? updated : e)));
      return true;
    } catch (err: unknown) {
      console.error('Failed to update event:', err);
      return false;
    }
  }

  public async deleteEvent(eventId: string): Promise<boolean> {
    try {
      await firstValueFrom(this.calendarService.deleteCalendarEvent(eventId));
      this.applyChange((events) => events.filter((e) => e.id !== eventId));
      return true;
    } catch (err: unknown) {
      console.error('Failed to delete event:', err);
      return false;
    }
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
