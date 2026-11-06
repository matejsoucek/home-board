// Author: Matěj Souček (xsoucem00)

using System.ComponentModel.DataAnnotations;

using ITUHomeBoard.Models.Enums;
using ITUHomeBoard.Models.Models.Interfaces;

using Microsoft.EntityFrameworkCore;

namespace ITUHomeBoard.Models.Models;

public sealed class ShoppingItem : IEntity
{
    [Key] public Guid Id { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? RemovedAtDate { get; set; }

    [Required] public required Guid ShoppingListId { get; set; }

    [Required] public required Guid ShoppingCategoryId { get; set; }

    [StringLength(150)]
    [Required] public required string Name { get; set; }

    [Precision(10, 2)]
    [Required] public decimal Quantity { get; set; } = 1m;

    public ShoppingUnit Unit { get; set; } = ShoppingUnit.Piece;
}