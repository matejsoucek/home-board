// Author: xbondao00

import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CreateKanbanTaskRequest,
  KanbanTask,
  UpdateKanbanTaskRequest,
} from '../models/kanban.model';
import { API_URL } from '../tokens/api-url.token';

@Service()
export class KanbanApiService {
  private http = inject(HttpClient);
  private apiUrl = inject(API_URL);

  getTasks(): Observable<KanbanTask[]> {
    return this.http.get<KanbanTask[]>(`${this.apiUrl}/kanban/tasks`);
  }

  createTask(request: CreateKanbanTaskRequest): Observable<KanbanTask> {
    return this.http.post<KanbanTask>(`${this.apiUrl}/kanban/tasks`, request);
  }

  updateTask(taskId: string, request: UpdateKanbanTaskRequest): Observable<KanbanTask> {
    return this.http.put<KanbanTask>(`${this.apiUrl}/kanban/tasks/${taskId}`, request);
  }

  deleteTask(taskId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/kanban/tasks/${taskId}`);
  }
}
