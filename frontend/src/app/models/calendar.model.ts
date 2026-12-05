// Author: Mykola Bondar (xbondam00)

export interface CalendarEventResponse {
  id: string;
  title: string;
  description?: string | null;
  startTime: string;
  endTime?: string | null;
  createdById: string;
  createdByName: string;
}

export interface CreateCalendarEventRequest {
  createById: string;
  title: string;
  description?: string | null;
  startTime: string;
  endTime?: string | null;
}

export interface UpdateCalendarEventRequest {
  createById: string;
  title: string;
  description?: string | null;
  startTime: string;
  endTime?: string | null;
}

export interface CalendarEventFormModel {
  title: string;
  description?: string | null;
  startTime: string;
  endTime: string;
}
