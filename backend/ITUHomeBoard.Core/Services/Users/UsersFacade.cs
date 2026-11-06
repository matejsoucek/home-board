// Author: Filip Vondrák (xvondr00)

using ITUHomeBoard.Core.Models.Responses.Generic;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Mapster;

namespace ITUHomeBoard.Core.Services.Users;

public sealed class UsersFacade(
    IUserRepository userRepository)
{
    public async Task<List<UserResponse>> GetUsers()
    {
        var users = await userRepository.GetAllAsync();
        return users.Adapt<List<UserResponse>>();
    }

    public async Task<UserResponse?> GetUser(string username)
    {
        var user = await userRepository.GetByUsernameAsync(username);
        return user?.Adapt<UserResponse>();
    }

    public async Task<UserResponse?> GetUser(Guid userId)
    {
        var user = await userRepository.GetByIdAsync(userId);
        return user?.Adapt<UserResponse>();
    }
}