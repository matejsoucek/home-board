// Author: Filip Vondrák (xvondr00)

namespace ITUHomeBoard.Core.Models.Responses.Finances;

public record UserBalanceResponse
{
    public required Guid Id { get; init; }

    public required string Username { get; init; }

    public required string DisplayName { get; init; }

    public required string Name { get; init; }

    public required string Surname { get; init; }

    public required string Email { get; init; }

    public string? ProfilePictureUrl { get; init; }

    public required decimal Balance { get; init; }
}