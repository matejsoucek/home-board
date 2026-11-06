// Author: xbondao00

export interface KanbanUser {
  id: string;
  username: string;
  displayName: string;
  profilePictureUrl: string | null;
}

export interface KanbanTask {
  id: string;
  columnId: string;
  title: string;
  description: string | null;
  createdBy: KanbanUser;
  assignees: KanbanUser[];
  deadline: string | null;
  weight: number;
  price: number | null;
  position: number;
  createdAt: string;
  completedAt: string | null;
  isArchived: boolean;
  archivedAt: string | null;
}

export interface KanbanColumn {
  id: string;
  name: string;
  position: number;
  isDone: boolean;
  autoArchiveAfterMinutes: number | null;
  tasks: KanbanTask[];
}

export interface KanbanTaskDraft {
  title: string;
  description: string | null;
  assigneeIds: string[];
  deadline: string | null;
  weight: number;
  price: number | null;
}

export interface CreateKanbanTaskRequest extends KanbanTaskDraft {
  columnId: string;
  createdById: string;
}

export type UpdateKanbanTaskRequest = KanbanTaskDraft;

export interface MoveKanbanTaskRequest {
  columnId: string;
  position: number;
}

export type KanbanDeadlineState = 'overdue' | 'today' | 'soon' | 'later';

export type KanbanAssigneeFilter = 'all' | 'mine' | 'unassigned' | 'overdue' | string;

export const KANBAN_AUTO_ARCHIVE_OPTIONS: readonly { minutes: number | null; label: string }[] = [
  { minutes: null, label: 'Nikdy' },
  { minutes: 5, label: 'Po 5 minutách' },
  { minutes: 60, label: 'Po hodině' },
  { minutes: 1440, label: 'Po 1 dni' },
  { minutes: 4320, label: 'Po 3 dnech' },
  { minutes: 10080, label: 'Po týdnu' },
  { minutes: 43200, label: 'Po 30 dnech' },
];

export const KANBAN_WEIGHTS: readonly number[] = [1, 2, 3, 4, 5];

export const KANBAN_WEIGHT_LABELS: Record<number, string> = {
  1: 'Drobnost',
  2: 'Lehký',
  3: 'Střední',
  4: 'Náročný',
  5: 'Velice obtížné',
};
