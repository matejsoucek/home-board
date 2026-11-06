// Author: Filip Vondrák (xvondr00)

namespace ITUHomeBoard.Core.Models.Responses.Generic;

public sealed record UserResponse
{
    public required Guid Id { get; init; }
    public required string Username { get; init; }
    public required string Email { get; init; }
}