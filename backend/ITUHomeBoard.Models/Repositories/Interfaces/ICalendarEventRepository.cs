// Author: Mykola Bondar (xbondam00)

using ITUHomeBoard.Models.Models;

namespace ITUHomeBoard.Models.Repositories.Interfaces;

public interface ICalendarEventRepository : IRepository<CalendarEvent>
{
    Task<List<CalendarEvent>> GetAllCalendarEventsAsync(
        bool trackChanges = false,
        CancellationToken cancellationToken = default);

    Task<CalendarEvent?> GetCalendarEventByIdAsync(
        Guid id,
        bool trackChanges = false,
        CancellationToken cancellationToken = default);
}