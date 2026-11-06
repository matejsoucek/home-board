// Author: xbondao00

using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Microsoft.EntityFrameworkCore;

namespace ITUHomeBoard.Models.Repositories;

public sealed class KanbanColumnRepository(ItuHomeBoardDbContext dbContext)
    : Repository<KanbanColumn>(dbContext), IKanbanColumnRepository
{
    public Task<List<KanbanColumn>> GetOrderedAsync(
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
    {
        var query = trackChanges ? DbSet : DbSet.AsNoTracking();

        return query
            .OrderBy(column => column.Position)
            .ToListAsync(cancellationToken);
    }

    public Task<List<KanbanColumn>> GetBoardAsync(
        CancellationToken cancellationToken = default)
    {
        return DbSet
            .AsNoTracking()
            .AsSplitQuery()
            .Include(column => column.Tasks.Where(task => !task.IsArchived))
                .ThenInclude(task => task.CreatedBy)
            .Include(column => column.Tasks.Where(task => !task.IsArchived))
                .ThenInclude(task => task.Assignees)
                    .ThenInclude(assignee => assignee.User)
            .OrderBy(column => column.Position)
            .ToListAsync(cancellationToken);
    }

    public Task InsertRangeAsync(
        IEnumerable<KanbanColumn> columns,
        CancellationToken cancellationToken = default)
    {
        return DbSet.AddRangeAsync(columns, cancellationToken);
    }
}