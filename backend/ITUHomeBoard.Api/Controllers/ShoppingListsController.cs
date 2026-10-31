// Author: Matěj Souček (xsoucem00)

using ITUHomeBoard.Core.Models.Requests.ShoppingLists;
using ITUHomeBoard.Core.Services.ShoppingLists;

using Microsoft.AspNetCore.Mvc;

namespace ITUHomeBoard.Api.Controllers;

[ApiController]
[Route("shopping-lists")]
public sealed class ShoppingListsController(ShoppingListsFacade facade) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetShoppingLists(CancellationToken cancellationToken)
    {
        var lists = await facade.GetShoppingLists(cancellationToken);
        return Ok(lists);
    }

    [HttpPost]
    public async Task<IActionResult> CreateShoppingList(
        [FromBody] CreateShoppingListRequest request,
        CancellationToken cancellationToken)
    {
        var list = await facade.CreateShoppingList(request, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, list);
    }
}