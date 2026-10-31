// Author: Matěj Souček (xsoucem00)

using System.ComponentModel.DataAnnotations;

namespace ITUHomeBoard.Core.Models.Requests.ShoppingCategories;

public sealed record CreateShoppingCategoryRequest
{
    [StringLength(100)]
    [Required] public required string Name { get; init; }
}