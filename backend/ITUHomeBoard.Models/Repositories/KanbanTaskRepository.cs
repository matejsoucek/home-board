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
            .Include(task => task.Assignees)
                .ThenInclude(assignee => assignee.User)
            .Where(task => task.CompletedAt == null)
            .OrderByDescending(task => task.CreatedAt)
            .ThenByDescending(task => task.Id)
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