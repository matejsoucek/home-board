// Author: Matěj Souček (xsoucem00)

using ITUHomeBoard.Models.Enums;

namespace ITUHomeBoard.Core.Models.Responses.Generic;

public sealed record ShoppingItemResponse
{
    public required Guid Id { get; init; }
    public required Guid ShoppingListId { get; init; }
    public required Guid ShoppingCategoryId { get; init; }
    public required string Name { get; init; }
    public required decimal Quantity { get; init; }
    public required ShoppingUnit Unit { get; init; }
}