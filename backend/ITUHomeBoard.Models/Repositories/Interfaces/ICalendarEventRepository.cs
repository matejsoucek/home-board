// Author: Mykola Bondar (xbondam00)

using ITUHomeBoard.Models.Models;

namespace ITUHomeBoard.Models.Repositories.Interfaces;

public interface ICalendarEventRepository : IRepository<CalendarEvent>
{
    Task<List<CalendarEvent>> GetByDateRangeAsync(
        DateTime startDate,
        DateTime endDate,
        bool trackChanges =  false,
        CancellationToken cancellationToken = default);
}