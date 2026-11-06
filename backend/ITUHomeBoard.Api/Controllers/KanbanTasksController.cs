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
    [HttpGet("{taskId:guid}")]
    [ProducesResponseType<KanbanTaskResponse>(statusCode: StatusCodes.Status200OK)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetTask(
        Guid taskId,
        CancellationToken cancellationToken)
    {
        var task = await facade.GetTask(taskId, cancellationToken);
        if (task is null) return NotFound($"Task with id {taskId} not found");
        return Ok(task);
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
        if (task is null) return NotFound("Column or some of the users not found");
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

    [HttpPut("{taskId:guid}/move")]
    [ProducesResponseType<KanbanTaskResponse>(statusCode: StatusCodes.Status200OK)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> MoveTask(
        Guid taskId,
        [FromBody] MoveKanbanTaskRequest request,
        CancellationToken cancellationToken)
    {
        var task = await facade.MoveTask(taskId, request, cancellationToken);
        if (task is null) return NotFound("Task or column not found");
        return Ok(task);
    }

    [HttpPut("{taskId:guid}/archive")]
    [ProducesResponseType<KanbanTaskResponse>(statusCode: StatusCodes.Status200OK)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ArchiveTask(
        Guid taskId,
        [FromBody] ArchiveKanbanTaskRequest request,
        CancellationToken cancellationToken)
    {
        var task = await facade.ArchiveTask(taskId, request, cancellationToken);
        if (task is null) return NotFound($"Task with id {taskId} not found");
        return Ok(task);
    }

    [HttpDelete("{taskId:guid}")]
    [ProducesResponseType(statusCode: StatusCodes.Status204NoContent)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteTask(
        Guid taskId,
        CancellationToken cancellationToken)
    {
        var deleted = await facade.DeleteTask(taskId, cancellationToken);
        if (!deleted) return NotFound($"Task with id {taskId} not found");
        return NoContent();
    }
}