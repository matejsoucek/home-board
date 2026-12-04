// Author: xbondao00

export interface KanbanUser {
  id: string;
  displayName: string;
  profilePictureUrl: string | null;
}

export interface KanbanTask {
  id: string;
  title: string;
  description: string | null;
  createdBy: KanbanUser;
  assignees: KanbanUser[];
  createdAt: string;
}

export interface KanbanTaskDraft {
  title: string;
  description: string | null;
  assigneeIds: string[];
}

export interface CreateKanbanTaskRequest extends KanbanTaskDraft {
  createdById: string;
}
