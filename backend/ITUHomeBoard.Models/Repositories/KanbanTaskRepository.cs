// Author: xbondao00

using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Microsoft.EntityFrameworkCore;

namespace ITUHomeBoard.Models.Repositories;

public sealed class KanbanTaskRepository(ItuHomeBoardDbContext dbContext)
    : Repository<KanbanTask>(dbContext), IKanbanTaskRepository
{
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

    public Task<List<KanbanTask>> GetByColumnIdAsync(
        Guid columnId,
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
    {
        var query = trackChanges ? DbSet : DbSet.AsNoTracking();

        return query
            .Where(task => task.ColumnId == columnId && !task.IsArchived)
            .OrderBy(task => task.Position)
            .ToListAsync(cancellationToken);
    }

    public Task<List<KanbanTask>> GetArchivedByColumnIdAsync(
        Guid columnId,
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
    {
        var query = trackChanges ? DbSet : DbSet.AsNoTracking();

        return query
            .Where(task => task.ColumnId == columnId && task.IsArchived)
            .ToListAsync(cancellationToken);
    }

    public Task<List<KanbanTask>> GetArchivedAsync(
        CancellationToken cancellationToken = default)
    {
        return DbSet
            .AsNoTracking()
            .Include(task => task.CreatedBy)
            .Include(task => task.Assignees)
                .ThenInclude(assignee => assignee.User)
            .Where(task => task.IsArchived)
            .OrderByDescending(task => task.ArchivedAt)
            .ToListAsync(cancellationToken);
    }
}