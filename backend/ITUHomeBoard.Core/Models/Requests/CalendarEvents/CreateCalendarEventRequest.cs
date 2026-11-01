// Author: Mykola Bondar (xbondam00)

using System.ComponentModel.DataAnnotations;

namespace ITUHomeBoard.Core.Models.Requests.CalendarEvents;

public sealed record CreateCalendarEventRequest
{
    [Required] public required Guid CreateById {get; init; }
    
    [StringLength(100)]
    [Required] public required string Title { get; init; }
    
    [StringLength(500)]
    [Required] public string? Description { get; init; }
    
    [Required] public required DateTime StartTime { get; init; }
    
    [Required] public required DateTime EndTime { get; init; }
}