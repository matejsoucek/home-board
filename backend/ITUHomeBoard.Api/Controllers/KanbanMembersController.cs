// Author: xbondao00

using ITUHomeBoard.Core.Models.Responses.Kanban;
using ITUHomeBoard.Core.Services.Kanban;

using Microsoft.AspNetCore.Mvc;

namespace ITUHomeBoard.Api.Controllers;

[ApiController]
[Route("kanban/members")]
public sealed class KanbanMembersController(KanbanMembersFacade facade) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<List<KanbanUserResponse>>(statusCode: StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMembers(CancellationToken cancellationToken)
    {
        var members = await facade.GetMembers(cancellationToken);
        return Ok(members);
    }
}