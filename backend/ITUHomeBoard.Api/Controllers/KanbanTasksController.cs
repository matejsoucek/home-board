// Author: xbondao00

using ITUHomeBoard.Core.Models.Requests.Kanban;
using ITUHomeBoard.Core.Models.Responses.Kanban;
using ITUHomeBoard.Core.Services.Kanban;

using Microsoft.AspNetCore.Mvc;

namespace ITUHomeBoard.Api.Controllers;

[ApiController]
[Route("kanban/tasks")]
public sealed class KanbanTasksController(KanbanTasksFacade facade) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<List<KanbanTaskResponse>>(statusCode: StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTasks(
        [FromQuery] bool archived,
        CancellationToken cancellationToken)
    {
        var tasks = await facade.GetTasks(archived, cancellationToken);
        return Ok(tasks);
    }

    [HttpPost]
    [ProducesResponseType<KanbanTaskResponse>(statusCode: StatusCodes.Status201Created)]
    [ProducesResponseType(statusCode: StatusCodes.Status400BadRequest)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreateTask(
        [FromBody] CreateKanbanTaskRequest request,
        CancellationToken cancellationToken)
    {
        var task = await facade.CreateTask(request, cancellationToken);
        if (task is null) return NotFound("Some of the users not found");
        return StatusCode(StatusCodes.Status201Created, task);
    }

    [HttpPut("{taskId:guid}")]
    [ProducesResponseType<KanbanTaskResponse>(statusCode: StatusCodes.Status200OK)]
    [ProducesResponseType(statusCode: StatusCodes.Status400BadRequest)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateTask(
        Guid taskId,
        [FromBody] UpdateKanbanTaskRequest request,
        CancellationToken cancellationToken)
    {
        var task = await facade.UpdateTask(taskId, request, cancellationToken);
        if (task is null) return NotFound("Task or some of the users not found");
        return Ok(task);
    }

    [HttpPut("{taskId:guid}/archive")]
    [ProducesResponseType(statusCode: StatusCodes.Status204NoContent)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ArchiveTask(
        Guid taskId,
        CancellationToken cancellationToken)
    {
        var found = await facade.SetArchived(taskId, true, cancellationToken);
        if (!found) return NotFound($"Task with id {taskId} not found");
        return NoContent();
    }

    [HttpPut("{taskId:guid}/restore")]
    [ProducesResponseType(statusCode: StatusCodes.Status204NoContent)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RestoreTask(
        Guid taskId,
        CancellationToken cancellationToken)
    {
        var found = await facade.SetArchived(taskId, false, cancellationToken);
        if (!found) return NotFound($"Task with id {taskId} not found");
        return NoContent();
    }
}