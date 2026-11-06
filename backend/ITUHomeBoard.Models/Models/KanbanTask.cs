// Author: xbondao00

using System.ComponentModel.DataAnnotations;

using ITUHomeBoard.Models.Models.Interfaces;

using Microsoft.EntityFrameworkCore;

namespace ITUHomeBoard.Models.Models;

public sealed class KanbanTask : IEntity
{
    [Key] public Guid Id { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? RemovedAtDate { get; set; }

    [Required] public required Guid ColumnId { get; set; }

    public KanbanColumn? Column { get; set; }

    [StringLength(150)]
    [Required] public required string Title { get; set; }

    [StringLength(2000)]
    public string? Description { get; set; }

    [Required] public required Guid CreatedById { get; set; }

    public UserEntity? CreatedBy { get; set; }

    public DateTime? Deadline { get; set; }

    [Range(1, 5)]
    public int Weight { get; set; } = 1;

    [Precision(10, 2)]
    public decimal? Price { get; set; }

    public int Position { get; set; }

    public DateTime? CompletedAt { get; set; }

    public bool IsArchived { get; set; }

    public DateTime? ArchivedAt { get; set; }

    public List<KanbanTaskAssignee> Assignees { get; set; } = [];
}