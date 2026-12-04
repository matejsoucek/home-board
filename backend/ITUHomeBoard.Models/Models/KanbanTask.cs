// Author: xbondao00

using System.ComponentModel.DataAnnotations;

using ITUHomeBoard.Models.Models.Interfaces;

namespace ITUHomeBoard.Models.Models;

public sealed class KanbanTask : IEntity
{
    [Key] public Guid Id { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? RemovedAtDate { get; set; }

    [StringLength(150)]
    [Required] public required string Title { get; set; }

    [StringLength(2000)]
    public string? Description { get; set; }

    [Required] public required Guid CreatedById { get; set; }

    public UserEntity? CreatedBy { get; set; }

    public DateTime? CompletedAt { get; set; }

    public List<KanbanTaskAssignee> Assignees { get; set; } = [];
}