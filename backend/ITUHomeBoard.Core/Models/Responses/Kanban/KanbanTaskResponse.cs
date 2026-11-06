// Author: xbondao00

namespace ITUHomeBoard.Core.Models.Responses.Kanban;

public sealed record KanbanTaskResponse
{
    public required Guid Id { get; init; }
    public required Guid ColumnId { get; init; }
    public required string Title { get; init; }
    public string? Description { get; init; }
    public required KanbanUserResponse CreatedBy { get; init; }
    public required List<KanbanUserResponse> Assignees { get; init; }
    public DateTime? Deadline { get; init; }
    public required int Weight { get; init; }
    public decimal? Price { get; init; }
    public required int Position { get; init; }
    public required DateTime CreatedAt { get; init; }
    public DateTime? CompletedAt { get; init; }
    public required bool IsArchived { get; init; }
    public DateTime? ArchivedAt { get; init; }
}