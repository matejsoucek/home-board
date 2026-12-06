// Author: Mykola Bondar (xbondam00)

import { HttpClient, HttpResourceRef, httpResource } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CalendarEventResponse,
  CreateCalendarEventRequest,
  UpdateCalendarEventRequest
} from '../models/calendar.model';
import { API_URL } from '../tokens/api-url.token';

@Service()
export class CalendarService {
  private readonly http: HttpClient = inject(HttpClient);
  private readonly apiUrl: string = inject(API_URL);

  public getCalendarEvents(): HttpResourceRef<CalendarEventResponse[]> {
    return httpResource<CalendarEventResponse[]>(
      () => `${this.apiUrl}/calendar-events`,
      {
        defaultValue: [],
      },
    );
  }

  public getCalendarEventById(eventId: string): Observable<CalendarEventResponse> {
    return this.http.get<CalendarEventResponse>(`${this.apiUrl}/calendar-events/${eventId}`);
  }

  public createCalendarEvent(request: CreateCalendarEventRequest): Observable<CalendarEventResponse> {
    return this.http.post<CalendarEventResponse>(`${this.apiUrl}/calendar-events`, request);
  }

  public updateCalendarEvent(eventId: string, request: UpdateCalendarEventRequest): Observable<CalendarEventResponse> {
    return this.http.put<CalendarEventResponse>(`${this.apiUrl}/calendar-events/${eventId}`, request);
  }

  public deleteCalendarEvent(eventId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/calendar-events/${eventId}`);
  }
}
