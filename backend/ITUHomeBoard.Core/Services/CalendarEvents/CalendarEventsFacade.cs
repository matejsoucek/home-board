// Author: Mykola Bondar (xbondam00)

using ITUHomeBoard.Core.Models.Requests.CalendarEvents;
using ITUHomeBoard.Core.Models.Responses.Generic;

using ITUHomeBoard.Models;
using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

namespace ITUHomeBoard.Core.Services.CalendarEvents;

public sealed class CalendarEventsFacade(
    ICalendarEventRepository calendarEventRepository,
    IUserRepository userRepository,
    ItuHomeBoardDbContext dbContext)
{
    public async Task<List<CalendarEventResponse>> GetCalendarEvents(
        DateTime? startDate = null,
        DateTime? endDate = null,
        CancellationToken cancellationToken = default)
    {
        List<CalendarEvent> events;

        if (startDate.HasValue && endDate.HasValue)
        {
            events = await calendarEventRepository.GetByDateRangeAsync(
                startDate.Value, endDate.Value, cancellationToken: cancellationToken);
        }
        else
        {
            var allEvents = await calendarEventRepository.GetAllAsync(cancellationToken: cancellationToken);
            events = allEvents.OrderBy(e => e.StartTime).ToList();
        }

        var users = await userRepository.GetAllAsync(cancellationToken: cancellationToken);
        var userNamesById = users.ToDictionary(u => u.Id, u => u.Username);

        return events
            .Select(ev => MapToResponse(ev, userNamesById.GetValueOrDefault(ev.CreatedById)))
            .ToList();
    }

    public async Task<CalendarEventResponse?> GetCalendarEventById(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var ev = await calendarEventRepository.GetByIdAsync(id, cancellationToken: cancellationToken);
        if (ev is null) return null;

        var user = await userRepository.GetByIdAsync(ev.CreatedById, cancellationToken: cancellationToken);
        return MapToResponse(ev, user?.Username);
    }

    public async Task<CalendarEventResponse?> CreateCalendarEvent(
        CreateCalendarEventRequest request,
        CancellationToken cancellationToken = default)
    {
        var user = await userRepository.GetByIdAsync(request.CreateById, cancellationToken: cancellationToken);
        if (user is null) return null;

        var ev = new CalendarEvent
        {
            Id = Guid.NewGuid(),
            CreatedById = request.CreateById,
            Title = request.Title.Trim(),
            Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim(),
            StartTime = request.StartTime,
            EndTime = request.EndTime
        };

        await calendarEventRepository.InsertAsync(ev, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);

        return MapToResponse(ev, user.Username);
    }

    public async Task<CalendarEventResponse?> UpdateCalendarEvent(
        Guid id,
        UpdateCalendarRequest request,
        CancellationToken cancellationToken = default)
    {
        var ev = await calendarEventRepository.GetByIdAsync(id, trackChanges: true, cancellationToken: cancellationToken);
        if (ev is null) return null;

        ev.Title = request.Title.Trim();
        ev.Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim();
        ev.StartTime = request.StartTime;
        ev.EndTime = request.EndTime;

        await dbContext.SaveChangesAsync(cancellationToken);

        var user = await userRepository.GetByIdAsync(ev.CreatedById, cancellationToken: cancellationToken);
        return MapToResponse(ev, user?.Username);
    }

    public async Task<bool> DeleteCalendarEvent(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var ev = await calendarEventRepository.GetByIdAsync(id, cancellationToken: cancellationToken);
        if (ev is null) return false;

        await calendarEventRepository.DeleteAsync(id, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);

        return true;
    }

    private static CalendarEventResponse MapToResponse(CalendarEvent ev, string? createdByName) =>
        new()
        {
            ID = ev.Id,
            CreatedById = ev.CreatedById,
            CreatedByName = string.IsNullOrWhiteSpace(createdByName) ? "Neznámý uživatel" : createdByName,
            Title = ev.Title,
            Description = ev.Description,
            StartTime = ev.StartTime,
            EndTime = ev.EndTime
        };
}