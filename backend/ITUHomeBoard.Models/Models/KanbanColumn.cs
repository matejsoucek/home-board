// Author: xbondao00

using System.ComponentModel.DataAnnotations;

using ITUHomeBoard.Models.Models.Interfaces;

namespace ITUHomeBoard.Models.Models;

public sealed class KanbanColumn : IEntity
{
    [Key] public Guid Id { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? RemovedAtDate { get; set; }

    [StringLength(50)]
    [Required] public required string Name { get; set; }

    public int Position { get; set; }

    public bool IsDone { get; set; }

    public int? AutoArchiveAfterMinutes { get; set; }

    public List<KanbanTask> Tasks { get; set; } = [];
}