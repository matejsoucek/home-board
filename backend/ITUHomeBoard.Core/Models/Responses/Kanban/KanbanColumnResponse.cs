// Author: xbondao00

namespace ITUHomeBoard.Core.Models.Responses.Kanban;

public sealed record KanbanColumnResponse
{
    public required Guid Id { get; init; }
    public required string Name { get; init; }
    public required int Position { get; init; }
    public required bool IsDone { get; init; }
    public int? AutoArchiveAfterMinutes { get; init; }
    public required List<KanbanTaskResponse> Tasks { get; init; }
}