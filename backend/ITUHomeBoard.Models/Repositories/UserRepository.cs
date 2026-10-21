using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace ITUHomeBoard.Models.Repositories;

public sealed class UserRepository(ItuHomeBoardDbContext dbContext) 
    : Repository<UserEntity>(dbContext), IUserRepository
{
    public Task<UserEntity?> GetByUsernameAsync(string username, bool trackChanges = false, CancellationToken cancellationToken = default)
    {
        var query = trackChanges ? DbSet : DbSet.AsNoTracking();

        return query.FirstOrDefaultAsync(user => user.Username == username, cancellationToken);
    }
}