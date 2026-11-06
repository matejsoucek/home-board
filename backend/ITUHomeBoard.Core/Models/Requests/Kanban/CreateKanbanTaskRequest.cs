// Author: xbondao00

using System.ComponentModel.DataAnnotations;

namespace ITUHomeBoard.Core.Models.Requests.Kanban;

public sealed record CreateKanbanTaskRequest
{
    [Required] public required Guid ColumnId { get; init; }

    [StringLength(150, MinimumLength = 1)]
    [Required] public required string Title { get; init; }

    [StringLength(2000)]
    public string? Description { get; init; }

    [Required] public required Guid CreatedById { get; init; }

    public List<Guid> AssigneeIds { get; init; } = [];

    public DateTime? Deadline { get; init; }

    [Range(1, 5)]
    public int Weight { get; init; } = 1;

    [Range(typeof(decimal), "0", "99999999.99", ParseLimitsInInvariantCulture = true)]
    public decimal? Price { get; init; }
}