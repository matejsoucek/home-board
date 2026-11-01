// Author: Mykola Bondar (xbondam00)

namespace ITUHomeBoard.Core.Models.Responses.Generic;

public sealed record CalendarEventResponse
{
    public required Guid ID { get; init; }
    
    public required Guid CreatedByID { get; init; }
    
    public required string Title { get; init; }
    
    public string? Description { get; init; }
    
    public required DateTime StartTime { get; init; }
    
    public required DateTime EndTime { get; init; }
}