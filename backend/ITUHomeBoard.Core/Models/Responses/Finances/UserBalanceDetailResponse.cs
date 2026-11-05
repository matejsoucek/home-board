// Author: Filip Vondrák (xvondr00)

namespace ITUHomeBoard.Core.Models.Responses.Finances;

public sealed record UserBalanceDetailResponse : UserBalanceResponse
{
    public required List<UserDebtResponse> RelatedDebts { get; init; } = [];
}