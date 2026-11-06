// Author: xbondao00

using System.ComponentModel.DataAnnotations;

namespace ITUHomeBoard.Core.Models.Requests.Kanban;

public sealed record MoveKanbanTaskRequest
{
    [Required] public required Guid ColumnId { get; init; }

    [Range(0, int.MaxValue)]
    public required int Position { get; init; }
}