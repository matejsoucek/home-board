// Author: xbondao00

import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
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

  getTasks(): Observable<KanbanTask[]> {
    return this.http.get<KanbanTask[]>(`${this.apiUrl}/kanban/tasks`);
  }

  getMembers(): Observable<KanbanUser[]> {
    return this.http.get<KanbanUser[]>(`${this.apiUrl}/kanban/members`);
  }

  createTask(request: CreateKanbanTaskRequest): Observable<KanbanTask> {
    return this.http.post<KanbanTask>(`${this.apiUrl}/kanban/tasks`, request);
  }

  updateTask(taskId: string, request: KanbanTaskDraft): Observable<KanbanTask> {
    return this.http.put<KanbanTask>(`${this.apiUrl}/kanban/tasks/${taskId}`, request);
  }

  completeTask(taskId: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/kanban/tasks/${taskId}/complete`, {});
  }

  deleteTask(taskId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/kanban/tasks/${taskId}`);
  }
}
