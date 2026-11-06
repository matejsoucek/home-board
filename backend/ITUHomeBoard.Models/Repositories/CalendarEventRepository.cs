// Author: Mykola Bondar (xbondam00)

using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Microsoft.EntityFrameworkCore;

namespace ITUHomeBoard.Models.Repositories;

public sealed class CalendarEventRepository(ItuHomeBoardDbContext dbContext)
    : Repository<CalendarEvent>(dbContext), ICalendarEventRepository
{
    public Task<List<CalendarEvent>> GetByDateRangeAsync(
        DateTime startDate,
        DateTime endDate,
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
    {
        var query = trackChanges ? DbSet : DbSet.AsNoTracking();

        return query
            .Where(ev => ev.StartTime < endDate && ev.EndTime > startDate)
            .OrderBy(ev => ev.StartTime)
            .ToListAsync(cancellationToken);
    }
}