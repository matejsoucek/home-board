// Author: Mykola Bondar (xbondam00)

using ITUHomeBoard.Core.Models.Requests.CalendarEvents;
using ITUHomeBoard.Core.Services.CalendarEvents;

using Microsoft.AspNetCore.Mvc;

namespace ITUHomeBoard.Api.Controllers;

[ApiController]
[Route("calendar-events")]
public sealed class CalendarEventsController(CalendarEventsFacade facade) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetCalendarEvents(
        [FromQuery] DateTime? startDate,
        [FromQuery] DateTime? endDate,
        CancellationToken cancellationToken)
    {
        var events = await facade.GetCalendarEvents(startDate, endDate, cancellationToken);
        return Ok(events);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetCalendarEventById(
        Guid id,
        CancellationToken cancellationToken)
    {
        var ev = await facade.GetCalendarEventById(id, cancellationToken);
        if (ev is null) return NotFound($"Calendar event with id {id} not found");
        return Ok(ev);
    }

    [HttpPost]
    public async Task<IActionResult> CreateCalendarEvent(
        [FromBody] CreateCalendarEventRequest request,
        CancellationToken cancellationToken)
    {
        var createdEvent = await facade.CreateCalendarEvent(request, cancellationToken);
        if (createdEvent is null) return NotFound("User specified as creator was not found");
        
        return StatusCode(StatusCodes.Status201Created, createdEvent);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateCalendarEvent(
        Guid id,
        [FromBody] UpdateCalendarRequest request,
        CancellationToken cancellationToken)
    {
        var updatedEvent = await facade.UpdateCalendarEvent(id, request, cancellationToken);
        if (updatedEvent is null) return NotFound($"Calendar event with id {id} not found");
        return Ok(updatedEvent);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteCalendarEvent(
        Guid id,
        CancellationToken cancellationToken)
    {
        var deleted = await facade.DeleteCalendarEvent(id, cancellationToken);
        if (!deleted) return NotFound($"Calendar event with id {id} not found");
        return NoContent();
    }
}