// Author: Matěj Souček (xsoucem00)

using System.ComponentModel.DataAnnotations;

using ITUHomeBoard.Models.Models.Interfaces;

namespace ITUHomeBoard.Models.Models;

public sealed class ShoppingCategory : IEntity
{
    [Key] public Guid Id { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? RemovedAtDate { get; set; }

    [StringLength(100)]
    [Required] public required string Name { get; set; }
}