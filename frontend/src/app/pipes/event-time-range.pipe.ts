// Author: Mykola Bondar (xbondam00)

import { Pipe, PipeTransform } from '@angular/core';
import { CalendarEventResponse } from '../models/calendar.model';

@Pipe({
  name: 'eventTimeRange',
  standalone: true,
})
export class EventTimeRangePipe implements PipeTransform {
  private readonly timeFormatter = new Intl.DateTimeFormat('cs-CZ', {
    hour: '2-digit',
    minute: '2-digit',
  });

  transform(event: CalendarEventResponse, groupDateKey: string): string {
    const start = new Date(event.startTime);
    const startKey = this.toDateKey(start);
    const startTime = this.timeFormatter.format(start);

    if (!event.endTime) {
      return startTime;
    }

    const end = new Date(event.endTime);
    const endKey = this.toDateKey(end);
    const endTime = this.timeFormatter.format(end);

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
}
