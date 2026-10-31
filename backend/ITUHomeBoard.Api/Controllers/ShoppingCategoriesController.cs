// Author: Matěj Souček (xsoucem00)

using ITUHomeBoard.Core.Models.Requests.ShoppingCategories;
using ITUHomeBoard.Core.Services.ShoppingCategories;

using Microsoft.AspNetCore.Mvc;

namespace ITUHomeBoard.Api.Controllers;

[ApiController]
[Route("shopping-categories")]
public sealed class ShoppingCategoriesController(ShoppingCategoriesFacade facade) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetShoppingCategories()
    {
        var categories = await facade.GetShoppingCategories();
        return Ok(categories);
    }

    [HttpPost]
    public async Task<IActionResult> CreateShoppingCategory(
        [FromBody] CreateShoppingCategoryRequest request,
        CancellationToken cancellationToken)
    {
        var category = await facade.CreateShoppingCategory(request, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, category);
    }
}