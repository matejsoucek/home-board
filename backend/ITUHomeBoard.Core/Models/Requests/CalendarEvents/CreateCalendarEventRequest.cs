// Author: Mykola Bondar (xbondam00)

using System.ComponentModel.DataAnnotations;

namespace ITUHomeBoard.Core.Models.Requests.CalendarEvents;

public sealed record CreateCalendarEventRequest : IValidatableObject
{
    [Required] public required Guid CreateById { get; init; }

    [StringLength(100)]
    [Required] public required string Title { get; init; }

    [StringLength(500)]
    public string? Description { get; init; }

    [Required] public required DateTime StartTime { get; init; }

    public DateTime? EndTime { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (EndTime.HasValue && EndTime.Value < StartTime)
        {
            yield return new ValidationResult(
                "End time must not be earlier than start time.",
                [nameof(EndTime)]);
        }
    }
}