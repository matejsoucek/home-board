// Author: Mykola Bondar (xbondam00)

export interface CalendarEventResponse {
  id: string;
  title: string;
  description?: string | null;
  startTime: string;
  endTime: string;
  createdById: string;
}

export interface CreateCalendarEventRequest {
  title: string;
  description?: string | null;
  startTime: string;
  endTime: string;
}

export type UpdateCalendarEventRequest = CreateCalendarEventRequest;

export interface CalendarEventFormModel {
  title: string;
  description?: string | null;
  startTime: string;
  endTime: string;
}
