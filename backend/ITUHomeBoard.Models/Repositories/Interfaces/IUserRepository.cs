using ITUHomeBoard.Models.Models;

namespace ITUHomeBoard.Models.Repositories.Interfaces;

public interface IUserRepository : IRepository<UserEntity>
{
    public Task<UserEntity?> GetByUsernameAsync(
        string username,
        bool trackChanges = false,
        CancellationToken cancellationToken = default);
}