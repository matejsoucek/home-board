// Author: Matěj Souček (xsoucem00)

using System.ComponentModel.DataAnnotations;

using ITUHomeBoard.Models.Enums;

namespace ITUHomeBoard.Core.Models.Requests.ShoppingItems;

public sealed record UpdateShoppingItemRequest
{
    [Required] public required Guid ShoppingCategoryId { get; init; }

    [StringLength(150)]
    [Required] public required string Name { get; init; }

    [Range(typeof(decimal), "0.01", "99999999.99",
        ParseLimitsInInvariantCulture = true)]
    public decimal Quantity { get; init; } = 1m;

    [EnumDataType(typeof(ShoppingUnit))]
    public ShoppingUnit Unit { get; init; } = ShoppingUnit.Piece;
}