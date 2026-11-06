// Author: xbondao00

using System.ComponentModel.DataAnnotations;

using ITUHomeBoard.Models.Models.Interfaces;

namespace ITUHomeBoard.Models.Models;

public sealed class KanbanTaskAssignee : IEntity
{
    [Key] public Guid Id { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? RemovedAtDate { get; set; }

    [Required] public required Guid TaskId { get; set; }

    public KanbanTask? Task { get; set; }

    [Required] public required Guid UserId { get; set; }

    public UserEntity? User { get; set; }
}