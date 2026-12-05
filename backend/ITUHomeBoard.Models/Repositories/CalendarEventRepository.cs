// Author: Mykola Bondar (xbondam00)

using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Microsoft.EntityFrameworkCore;

namespace ITUHomeBoard.Models.Repositories;

public sealed class CalendarEventRepository(ItuHomeBoardDbContext dbContext)
    : Repository<CalendarEvent>(dbContext), ICalendarEventRepository
{
    public Task<List<CalendarEvent>> GetAllCalendarEventsAsync(
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
        => (trackChanges ? DbSet : DbSet.AsNoTracking())
            .Include(ev => ev.CreatedBy)
            .Where(ev => ev.RemovedAtDate == null)
            .OrderBy(ev => ev.StartTime)
            .ToListAsync(cancellationToken);

    public Task<CalendarEvent?> GetCalendarEventByIdAsync(
        Guid id,
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
        => (trackChanges ? DbSet : DbSet.AsNoTracking())
            .Include(ev => ev.CreatedBy)
            .Where(ev => ev.RemovedAtDate == null)
            .FirstOrDefaultAsync(ev => ev.Id == id, cancellationToken);

    public Task<List<CalendarEvent>> GetByDateRangeAsync(
        DateTime startDate,
        DateTime endDate,
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
        => (trackChanges ? DbSet : DbSet.AsNoTracking())
            .Include(ev => ev.CreatedBy)
            .Where(ev => ev.RemovedAtDate == null && ev.StartTime < endDate && ev.EndTime > startDate)
            .OrderBy(ev => ev.StartTime)
            .ToListAsync(cancellationToken);
}