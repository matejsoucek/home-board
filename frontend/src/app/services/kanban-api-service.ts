// Author: xbondao00

import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service, Signal } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CreateKanbanTaskRequest,
  KanbanTask,
  KanbanTaskDraft,
  KanbanUser,
} from '../models/kanban.model';
import { API_URL } from '../tokens/api-url.token';

@Service()
export class KanbanApiService {
  private http = inject(HttpClient);
  private apiUrl = inject(API_URL);

  createTasksResource(): HttpResourceRef<KanbanTask[]> {
    return httpResource<KanbanTask[]>(() => `${this.apiUrl}/kanban/tasks`, { defaultValue: [] });
  }

  createArchiveResource(open: Signal<boolean>): HttpResourceRef<KanbanTask[]> {
    return httpResource<KanbanTask[]>(
      () => (open() ? `${this.apiUrl}/kanban/tasks?archived=true` : undefined),
      { defaultValue: [] },
    );
  }

  createMembersResource(): HttpResourceRef<KanbanUser[]> {
    return httpResource<KanbanUser[]>(() => `${this.apiUrl}/kanban/members`, { defaultValue: [] });
  }

  createTask(request: CreateKanbanTaskRequest): Observable<KanbanTask> {
    return this.http.post<KanbanTask>(`${this.apiUrl}/kanban/tasks`, request);
  }

  updateTask(taskId: string, request: KanbanTaskDraft): Observable<KanbanTask> {
    return this.http.put<KanbanTask>(`${this.apiUrl}/kanban/tasks/${taskId}`, request);
  }

  archiveTask(taskId: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/kanban/tasks/${taskId}/archive`, {});
  }

  restoreTask(taskId: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/kanban/tasks/${taskId}/restore`, {});
  }
}
