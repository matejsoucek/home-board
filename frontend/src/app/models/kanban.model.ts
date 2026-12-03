// Author: xbondao00

export interface KanbanUser {
  id: string;
  displayName: string;
}

export interface KanbanTask {
  id: string;
  title: string;
  description: string | null;
  createdBy: KanbanUser;
  createdAt: string;
}

export interface KanbanTaskDraft {
  title: string;
  description: string | null;
}

export interface CreateKanbanTaskRequest extends KanbanTaskDraft {
  createdById: string;
}

export type UpdateKanbanTaskRequest = KanbanTaskDraft;
