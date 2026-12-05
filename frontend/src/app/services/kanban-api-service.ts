// Author: xbondao00

import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateKanbanTaskRequest, KanbanTask, KanbanTaskDraft } from '../models/kanban.model';
import { API_URL } from '../tokens/api-url.token';

@Service()
export class KanbanApiService {
  private http = inject(HttpClient);
  private apiUrl = inject(API_URL);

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
