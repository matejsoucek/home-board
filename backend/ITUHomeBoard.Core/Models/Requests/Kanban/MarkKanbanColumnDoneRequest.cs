// Author: xbondao00

using System.ComponentModel.DataAnnotations;

namespace ITUHomeBoard.Core.Models.Requests.Kanban;

public sealed record MarkKanbanColumnDoneRequest
{
    [Required] public required bool IsDone { get; init; }
}