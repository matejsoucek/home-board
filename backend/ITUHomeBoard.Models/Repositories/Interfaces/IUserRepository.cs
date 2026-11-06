// Author: Filip Vondrák (xvondr00)

using ITUHomeBoard.Models.Models;

namespace ITUHomeBoard.Models.Repositories.Interfaces;

public interface IUserRepository : IRepository<UserEntity>
{
    public Task<UserEntity?> GetByUsernameAsync(
        string username,
        bool trackChanges = false,
        CancellationToken cancellationToken = default);

    public Task<List<(UserEntity User, decimal Balance, List<(UserEntity OtherUser, decimal Amount)> Debts)>> GetUsersWithBalance(
        bool trackChanges = false,
        CancellationToken cancellationToken = default);

    public Task<(UserEntity User, decimal Balance, List<(UserEntity OtherUser, decimal Amount)> Debts)?> GetUserDetailedBalance(
        Guid userId,
        bool trackChanges = false,
        CancellationToken cancellationToken = default);
}