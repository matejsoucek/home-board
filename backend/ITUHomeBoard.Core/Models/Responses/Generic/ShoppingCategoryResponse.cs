// Author: Matěj Souček (xsoucem00)

namespace ITUHomeBoard.Core.Models.Responses.Generic;

public sealed record ShoppingCategoryResponse
{
    public required Guid Id { get; init; }
    public required string Name { get; init; }
}