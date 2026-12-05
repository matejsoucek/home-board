// Author: xbondao00

using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Microsoft.EntityFrameworkCore;

namespace ITUHomeBoard.Models.Repositories;

public sealed class KanbanTaskRepository(ItuHomeBoardDbContext dbContext)
    : Repository<KanbanTask>(dbContext), IKanbanTaskRepository
{
    public Task<List<KanbanTask>> GetListAsync(
        bool archived = false,
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
    {
        var query = trackChanges ? DbSet : DbSet.AsNoTracking();

        return query
            .Include(task => task.CreatedBy)
            .Include(task => task.Assignees)
                .ThenInclude(assignee => assignee.User)
            .Where(task => archived ? task.RemovedAtDate != null : task.RemovedAtDate == null)
            .OrderBy(task => task.CreatedAt)
            .ThenBy(task => task.Id)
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
            .Include(task => task.Assignees)
                .ThenInclude(assignee => assignee.User)
            .FirstOrDefaultAsync(task => task.Id == id, cancellationToken);
    }
}