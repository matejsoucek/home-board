// Author: Filip Vondrák (xvondr00)

using ITUHomeBoard.Core.Models.Responses.Generic;
using ITUHomeBoard.Models.Enums;

namespace ITUHomeBoard.Core.Models.Responses.Finances;

public record PaymentResponse
{
    public required Guid Id { get; init; }

    public required string Name { get; init; }

    public required PaymentCategory Category { get; init; }

    public required decimal TotalAmount { get; init; }

    public decimal? UserBalance { get; init; }

    public required UserResponse PaidBy { get; init; }

    public DateTime CreatedAt { get; init; }

    public DateTime? RemovedAtDate { get; init; }
}