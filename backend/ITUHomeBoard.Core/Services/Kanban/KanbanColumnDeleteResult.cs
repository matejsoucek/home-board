// Author: xbondao00

namespace ITUHomeBoard.Core.Services.Kanban;

public enum KanbanColumnDeleteResult
{
    Deleted,
    NotFound,
    TargetNotFound,
    NotEmpty,
    LastColumn,
}