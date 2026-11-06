// Author: Filip Vondrák (xvondr00)

namespace ITUHomeBoard.Core.Models.Responses.Finances;

public sealed record UserDebtResponse
{
    public required Guid UserId { get; init; }

    public required string Username { get; init; }

    public required string DisplayName { get; init; }

    public string? ProfilePictureUrl { get; init; }

    public required decimal Amount { get; init; }

    public decimal Balance => Amount;
}