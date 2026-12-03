// Author: Matěj Souček (xsoucem00)

using System.ComponentModel.DataAnnotations;

namespace ITUHomeBoard.Core.Models.Requests.ShoppingItems;

public sealed record CompleteShoppingPurchaseRequest
{
    [MinLength(1)]
    [Required] public required List<Guid> ItemIds { get; init; }

    public ShoppingPurchasePaymentRequest? Payment { get; init; }
}