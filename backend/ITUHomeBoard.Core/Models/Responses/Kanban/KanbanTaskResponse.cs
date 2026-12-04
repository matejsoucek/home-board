// Author: xbondao00

namespace ITUHomeBoard.Core.Models.Responses.Kanban;

public sealed record KanbanTaskResponse
{
    public required Guid Id { get; init; }
    public required string Title { get; init; }
    public string? Description { get; init; }
    public required KanbanUserResponse CreatedBy { get; init; }
    public required List<KanbanUserResponse> Assignees { get; init; }
    public required DateTime CreatedAt { get; init; }
}