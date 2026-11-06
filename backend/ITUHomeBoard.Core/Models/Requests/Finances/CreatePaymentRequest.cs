// Author: Filip Vondrák (xvondr00)

using System.ComponentModel.DataAnnotations;

using ITUHomeBoard.Models.Enums;

namespace ITUHomeBoard.Core.Models.Requests.Finances;

public sealed record CreatePaymentRequest
{
    [Required]
    [StringLength(150)]
    public required string Name { get; init; }

    [Range(typeof(decimal), "0.01", "99999999.99", ParseLimitsInInvariantCulture = true)]
    public required decimal TotalAmount { get; init; }

    [Required]
    public required Guid PaidById { get; init; }

    [Required]
    [MinLength(1)]
    public required List<Guid> UserIds { get; init; } = [];

    public PaymentCategory Category { get; init; } = PaymentCategory.Other;
}