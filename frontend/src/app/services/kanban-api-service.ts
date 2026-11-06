// Author: xbondao00

import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CreateKanbanTaskRequest,
  KanbanColumn,
  KanbanTask,
  KanbanUser,
  MoveKanbanTaskRequest,
  UpdateKanbanTaskRequest,
} from '../models/kanban.model';
import { API_URL } from '../tokens/api-url.token';

@Service()
export class KanbanApiService {
  private http = inject(HttpClient);
  private apiUrl = inject(API_URL);

  getBoard(): Observable<KanbanColumn[]> {
    return this.http.get<KanbanColumn[]>(`${this.apiUrl}/kanban/board`);
  }

  getArchive(): Observable<KanbanTask[]> {
    return this.http.get<KanbanTask[]>(`${this.apiUrl}/kanban/archive`);
  }

  archiveTask(taskId: string, isArchived: boolean): Observable<KanbanTask> {
    return this.http.put<KanbanTask>(`${this.apiUrl}/kanban/tasks/${taskId}/archive`, {
      isArchived,
    });
  }

  archiveColumnTasks(columnId: string): Observable<number> {
    return this.http.post<number>(`${this.apiUrl}/kanban/columns/${columnId}/archive`, {});
  }

  setAutoArchive(columnId: string, minutes: number | null): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/kanban/columns/${columnId}/auto-archive`, {
      minutes,
    });
  }

  getMembers(): Observable<KanbanUser[]> {
    return this.http.get<KanbanUser[]>(`${this.apiUrl}/kanban/members`);
  }

  createColumn(name: string, position: number): Observable<KanbanColumn> {
    return this.http.post<KanbanColumn>(`${this.apiUrl}/kanban/columns`, { name, position });
  }

  renameColumn(columnId: string, name: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/kanban/columns/${columnId}`, { name });
  }

  markColumnDone(columnId: string, isDone: boolean): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/kanban/columns/${columnId}/done`, { isDone });
  }

  moveColumn(columnId: string, position: number): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/kanban/columns/${columnId}/position`, { position });
  }

  deleteColumn(columnId: string, moveTasksTo: string | null): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/kanban/columns/${columnId}`, {
      params: moveTasksTo ? { moveTasksTo } : {},
    });
  }

  createTask(request: CreateKanbanTaskRequest): Observable<KanbanTask> {
    return this.http.post<KanbanTask>(`${this.apiUrl}/kanban/tasks`, request);
  }

  updateTask(taskId: string, request: UpdateKanbanTaskRequest): Observable<KanbanTask> {
    return this.http.put<KanbanTask>(`${this.apiUrl}/kanban/tasks/${taskId}`, request);
  }

  moveTask(taskId: string, request: MoveKanbanTaskRequest): Observable<KanbanTask> {
    return this.http.put<KanbanTask>(`${this.apiUrl}/kanban/tasks/${taskId}/move`, request);
  }

  deleteTask(taskId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/kanban/tasks/${taskId}`);
  }
}
