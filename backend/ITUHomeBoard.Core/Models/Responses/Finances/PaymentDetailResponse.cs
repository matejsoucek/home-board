// Author: Filip Vondrák (xvondr00)

namespace ITUHomeBoard.Core.Models.Responses.Finances;

public sealed record PaymentDetailResponse : PaymentResponse
{
    public required List<PaymentShareResponse> Shares { get; init; } = [];
}