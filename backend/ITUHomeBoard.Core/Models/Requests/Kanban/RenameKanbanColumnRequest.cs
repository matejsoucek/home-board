// Author: xbondao00

using System.ComponentModel.DataAnnotations;

namespace ITUHomeBoard.Core.Models.Requests.Kanban;

public sealed record RenameKanbanColumnRequest
{
    [StringLength(50, MinimumLength = 1)]
    [Required] public required string Name { get; init; }
}