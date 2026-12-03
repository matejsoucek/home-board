// Author: xbondao00

using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Microsoft.EntityFrameworkCore;

namespace ITUHomeBoard.Models.Repositories;

public sealed class KanbanTaskRepository(ItuHomeBoardDbContext dbContext)
    : Repository<KanbanTask>(dbContext), IKanbanTaskRepository
{
    public Task<List<KanbanTask>> GetListAsync(
        CancellationToken cancellationToken = default)
    {
        return DbSet
            .AsNoTracking()
            .Include(task => task.CreatedBy)
            .OrderBy(task => task.CreatedAt)
            .ToListAsync(cancellationToken);
    }

    public Task<KanbanTask?> GetDetailAsync(
        Guid id,
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
    {
        var query = trackChanges ? DbSet : DbSet.AsNoTracking();

        return query
            .Include(task => task.CreatedBy)
            .FirstOrDefaultAsync(task => task.Id == id, cancellationToken);
    }
}