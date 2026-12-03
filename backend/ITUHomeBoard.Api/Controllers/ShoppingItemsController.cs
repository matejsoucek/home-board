// Author: Matěj Souček (xsoucem00)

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

    [HttpPut("{itemId:guid}")]
    public async Task<IActionResult> UpdateShoppingItem(
        Guid shoppingListId,
        Guid itemId,
        [FromBody] UpdateShoppingItemRequest request,
        CancellationToken cancellationToken)
    {
        var item = await facade.UpdateShoppingItem(shoppingListId, itemId, request, cancellationToken);
        if (item is null) return NotFound("Shopping item or category not found");
        return Ok(item);
    }

    [HttpDelete("{itemId:guid}")]
    public async Task<IActionResult> DeleteShoppingItem(
        Guid shoppingListId,
        Guid itemId,
        CancellationToken cancellationToken)
    {
        var deleted = await facade.DeleteShoppingItem(shoppingListId, itemId, cancellationToken);
        if (!deleted) return NotFound("Shopping item not found");
        return NoContent();
    }

    [HttpPost("purchase")]
    public async Task<IActionResult> CompletePurchase(
        Guid shoppingListId,
        [FromBody] CompleteShoppingPurchaseRequest request,
        CancellationToken cancellationToken)
    {
        var completed = await facade.CompletePurchase(shoppingListId, request, cancellationToken);
        if (!completed) return NotFound("Shopping list, some of the items or the payer not found");
        return NoContent();
    }
}