// Author: xbondao00

using System.ComponentModel.DataAnnotations;

namespace ITUHomeBoard.Core.Models.Requests.Kanban;

public sealed record CreateKanbanTaskRequest
{
    [StringLength(150)]
    [Required] public required string Title { get; init; }

    [StringLength(2000)]
    public string? Description { get; init; }

    public List<Guid> AssigneeIds { get; init; } = [];

    public required Guid CreatedById { get; init; }
}