// Author: Matěj Souček (xsoucem00)

using System.ComponentModel.DataAnnotations;

namespace ITUHomeBoard.Core.Models.Requests.ShoppingLists;

public sealed record CreateShoppingListRequest
{
    [StringLength(100)]
    [Required] public required string Name { get; init; }
}