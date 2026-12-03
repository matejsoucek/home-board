// Author: Matěj Souček (xsoucem00)

using System.ComponentModel.DataAnnotations;

namespace ITUHomeBoard.Core.Models.Requests.ShoppingItems;

public sealed record ShoppingPurchasePaymentRequest
{
    [Range(typeof(decimal), "0.01", "99999999.99",
        ParseLimitsInInvariantCulture = true)]
    public required decimal TotalAmount { get; init; }

    [Required] public required Guid PaidById { get; init; }

    [MinLength(1)]
    [Required] public required List<Guid> UserIds { get; init; }
}
