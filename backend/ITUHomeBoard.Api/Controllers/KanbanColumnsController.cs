// Author: xbondao00

using ITUHomeBoard.Core.Models.Requests.Kanban;
using ITUHomeBoard.Core.Models.Responses.Kanban;
using ITUHomeBoard.Core.Services.Kanban;

using Microsoft.AspNetCore.Mvc;

namespace ITUHomeBoard.Api.Controllers;

[ApiController]
[Route("kanban/columns")]
public sealed class KanbanColumnsController(
    KanbanColumnsFacade facade,
    KanbanTasksFacade tasksFacade) : ControllerBase
{
    [HttpPost]
    [ProducesResponseType<KanbanColumnResponse>(statusCode: StatusCodes.Status201Created)]
    [ProducesResponseType(statusCode: StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreateColumn(
        [FromBody] CreateKanbanColumnRequest request,
        CancellationToken cancellationToken)
    {
        var column = await facade.CreateColumn(request, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, column);
    }

    [HttpPut("{columnId:guid}")]
    [ProducesResponseType(statusCode: StatusCodes.Status204NoContent)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RenameColumn(
        Guid columnId,
        [FromBody] RenameKanbanColumnRequest request,
        CancellationToken cancellationToken)
    {
        var renamed = await facade.RenameColumn(columnId, request, cancellationToken);
        if (!renamed) return NotFound($"Column with id {columnId} not found");
        return NoContent();
    }

    [HttpPut("{columnId:guid}/done")]
    [ProducesResponseType(statusCode: StatusCodes.Status204NoContent)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> MarkColumnDone(
        Guid columnId,
        [FromBody] MarkKanbanColumnDoneRequest request,
        CancellationToken cancellationToken)
    {
        var marked = await facade.MarkColumnDone(columnId, request, cancellationToken);
        if (!marked) return NotFound($"Column with id {columnId} not found");
        return NoContent();
    }

    [HttpPut("{columnId:guid}/auto-archive")]
    [ProducesResponseType(statusCode: StatusCodes.Status204NoContent)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SetAutoArchive(
        Guid columnId,
        [FromBody] SetKanbanAutoArchiveRequest request,
        CancellationToken cancellationToken)
    {
        var updated = await facade.SetAutoArchive(columnId, request, cancellationToken);
        if (!updated) return NotFound($"Column with id {columnId} not found");
        return NoContent();
    }

    [HttpPost("{columnId:guid}/archive")]
    [ProducesResponseType<int>(statusCode: StatusCodes.Status200OK)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ArchiveColumnTasks(
        Guid columnId,
        CancellationToken cancellationToken)
    {
        var archived = await tasksFacade.ArchiveColumnTasks(columnId, cancellationToken);
        if (archived is null) return NotFound($"Column with id {columnId} not found");
        return Ok(archived);
    }

    [HttpPut("{columnId:guid}/position")]
    [ProducesResponseType(statusCode: StatusCodes.Status204NoContent)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> MoveColumn(
        Guid columnId,
        [FromBody] MoveKanbanColumnRequest request,
        CancellationToken cancellationToken)
    {
        var moved = await facade.MoveColumn(columnId, request, cancellationToken);
        if (!moved) return NotFound($"Column with id {columnId} not found");
        return NoContent();
    }

    [HttpDelete("{columnId:guid}")]
    [ProducesResponseType(statusCode: StatusCodes.Status204NoContent)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    [ProducesResponseType(statusCode: StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DeleteColumn(
        Guid columnId,
        [FromQuery] Guid? moveTasksTo,
        CancellationToken cancellationToken)
    {
        var result = await facade.DeleteColumn(columnId, moveTasksTo, cancellationToken);

        return result switch
        {
            KanbanColumnDeleteResult.Deleted => NoContent(),
            KanbanColumnDeleteResult.NotFound => NotFound($"Column with id {columnId} not found"),
            KanbanColumnDeleteResult.TargetNotFound => NotFound($"Target column with id {moveTasksTo} not found"),
            KanbanColumnDeleteResult.NotEmpty => Conflict("Column contains tasks, specify where to move them"),
            KanbanColumnDeleteResult.LastColumn => Conflict("The last column cannot be deleted"),
            _ => StatusCode(StatusCodes.Status500InternalServerError),
        };
    }
}