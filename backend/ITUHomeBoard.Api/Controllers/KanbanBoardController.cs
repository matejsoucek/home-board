// Author: xbondao00

using ITUHomeBoard.Core.Models.Responses.Kanban;
using ITUHomeBoard.Core.Services.Kanban;

using Microsoft.AspNetCore.Mvc;

namespace ITUHomeBoard.Api.Controllers;

[ApiController]
[Route("kanban")]
public sealed class KanbanBoardController(
    KanbanBoardFacade facade,
    KanbanTasksFacade tasksFacade) : ControllerBase
{
    [HttpGet("board")]
    [ProducesResponseType<List<KanbanColumnResponse>>(statusCode: StatusCodes.Status200OK)]
    public async Task<IActionResult> GetBoard(CancellationToken cancellationToken)
    {
        var board = await facade.GetBoard(cancellationToken);
        return Ok(board);
    }

    [HttpGet("archive")]
    [ProducesResponseType<List<KanbanTaskResponse>>(statusCode: StatusCodes.Status200OK)]
    public async Task<IActionResult> GetArchive(CancellationToken cancellationToken)
    {
        var tasks = await tasksFacade.GetArchivedTasks(cancellationToken);
        return Ok(tasks);
    }

    [HttpGet("members")]
    [ProducesResponseType<List<KanbanUserResponse>>(statusCode: StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMembers(CancellationToken cancellationToken)
    {
        var members = await facade.GetMembers(cancellationToken);
        return Ok(members);
    }
}