using ITUHomeBoard.Core.Models.Requests.ShoppingItems;
using ITUHomeBoard.Core.Services.ShoppingItems;

using Microsoft.AspNetCore.Mvc;

namespace ITUHomeBoard.Api.Controllers;

[ApiController]
[Route("shopping-lists/{shoppingListId:guid}/items")]
public sealed class ShoppingItemsController(ShoppingItemsFacade facade) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetShoppingItems(
        Guid shoppingListId,
        CancellationToken cancellationToken)
    {
        var items = await facade.GetShoppingItems(shoppingListId, cancellationToken);
        if (items is null) return NotFound($"Shopping list with id {shoppingListId} not found");
        return Ok(items);
    }

    [HttpPost]
    public async Task<IActionResult> CreateShoppingItem(
        Guid shoppingListId,
        [FromBody] CreateShoppingItemRequest request,
        CancellationToken cancellationToken)
    {
        var item = await facade.CreateShoppingItem(shoppingListId, request, cancellationToken);
        if (item is null) return NotFound("Shopping list or category not found");
        return StatusCode(StatusCodes.Status201Created, item);
    }
}