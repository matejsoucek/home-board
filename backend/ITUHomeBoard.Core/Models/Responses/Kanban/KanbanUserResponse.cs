// Author: xbondao00

namespace ITUHomeBoard.Core.Models.Responses.Kanban;

public sealed record KanbanUserResponse
{
    public required Guid Id { get; init; }
    public required string Username { get; init; }
    public required string DisplayName { get; init; }
    public string? ProfilePictureUrl { get; init; }
}