// Author: xbondao00

using System.ComponentModel.DataAnnotations;

namespace ITUHomeBoard.Core.Models.Requests.Kanban;

public sealed record CreateKanbanColumnRequest
{
    [StringLength(50, MinimumLength = 1)]
    [Required] public required string Name { get; init; }

    [Range(0, int.MaxValue)]
    public int? Position { get; init; }
}