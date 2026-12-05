// Author: Mykola Bondar (xbondam00)

namespace ITUHomeBoard.Core.Models.Responses.Generic;

public sealed record CalendarEventResponse
{
    public required Guid ID { get; init; }

    public required Guid CreatedById { get; init; }

    public string CreatedByName { get; init; } = string.Empty;

    public required string Title { get; init; }

    public string? Description { get; init; }

    public required DateTime StartTime { get; init; }

    public required DateTime? EndTime { get; init; }
}