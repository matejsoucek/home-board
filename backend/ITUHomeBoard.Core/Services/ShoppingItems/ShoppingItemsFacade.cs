using ITUHomeBoard.Core.Models.Requests.ShoppingItems;
using ITUHomeBoard.Core.Models.Responses.Generic;
using ITUHomeBoard.Models;
using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Mapster;

namespace ITUHomeBoard.Core.Services.ShoppingItems;

public sealed class ShoppingItemsFacade(
    IShoppingItemRepository shoppingItemRepository,
    IShoppingListRepository shoppingListRepository,
    IShoppingCategoryRepository shoppingCategoryRepository,
    ItuHomeBoardDbContext dbContext)
{
    public async Task<List<ShoppingItemResponse>?> GetShoppingItems(
        Guid shoppingListId,
        CancellationToken cancellationToken = default)
    {
        var list = await shoppingListRepository.GetByIdAsync(shoppingListId, cancellationToken: cancellationToken);
        if (list is null) return null;

        var items = await shoppingItemRepository.GetByShoppingListIdAsync(
            shoppingListId, cancellationToken: cancellationToken);

        return items.Adapt<List<ShoppingItemResponse>>();
    }

    public async Task<ShoppingItemResponse?> CreateShoppingItem(
        Guid shoppingListId,
        CreateShoppingItemRequest request,
        CancellationToken cancellationToken = default)
    {
        var list = await shoppingListRepository.GetByIdAsync(shoppingListId, cancellationToken: cancellationToken);
        if (list is null) return null;

        var category = await shoppingCategoryRepository.GetByIdAsync(
            request.ShoppingCategoryId, cancellationToken: cancellationToken);
        if (category is null) return null;

        var item = new ShoppingItem
        {
            Id = Guid.NewGuid(),
            ShoppingListId = shoppingListId,
            ShoppingCategoryId = request.ShoppingCategoryId,
            Name = request.Name.Trim(),
            Quantity = request.Quantity,
            Unit = request.Unit
        };

        await shoppingItemRepository.InsertAsync(item, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);

        return item.Adapt<ShoppingItemResponse>();
    }
}