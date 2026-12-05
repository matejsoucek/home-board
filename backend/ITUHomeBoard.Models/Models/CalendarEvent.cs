// Author: Mykola Bondar (xbondam00)

using System.ComponentModel.DataAnnotations;

using ITUHomeBoard.Models.Models.Interfaces;

namespace ITUHomeBoard.Models.Models;

public sealed class CalendarEvent : IEntity
{
    [Key] public Guid Id { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? RemovedAtDate { get; set; }

    [Required] public required Guid CreatedById { get; set; }

    public UserEntity? CreatedBy { get; set; }

    [StringLength(100)]
    [Required] public required string Title { get; set; }

    [StringLength(500)]
    public string? Description { get; set; }

    [Required] public required DateTime StartTime { get; set; }

    public required DateTime? EndTime { get; set; }
}