// Author: Matěj Souček (xsoucem00)

using ITUHomeBoard.Core.Models.Requests.Finances;
using ITUHomeBoard.Core.Models.Requests.ShoppingItems;
using ITUHomeBoard.Core.Models.Responses.Generic;
using ITUHomeBoard.Core.Services.Finances;
using ITUHomeBoard.Models;
using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Mapster;

namespace ITUHomeBoard.Core.Services.ShoppingItems;

public sealed class ShoppingItemsFacade(
    IShoppingItemRepository shoppingItemRepository,
    IShoppingListRepository shoppingListRepository,
    IShoppingCategoryRepository shoppingCategoryRepository,
    FinancesFacade financesFacade,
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
    public async Task<ShoppingItemResponse?> UpdateShoppingItem(
        Guid shoppingListId,
        Guid itemId,
        UpdateShoppingItemRequest request,
        CancellationToken cancellationToken = default)
    {
        var item = await shoppingItemRepository.GetByIdAsync(
            itemId, trackChanges: true, cancellationToken: cancellationToken);
        if (item is null || item.ShoppingListId != shoppingListId) return null;

        var category = await shoppingCategoryRepository.GetByIdAsync(
            request.ShoppingCategoryId, cancellationToken: cancellationToken);
        if (category is null) return null;

        item.ShoppingCategoryId = request.ShoppingCategoryId;
        item.Name = request.Name.Trim();
        item.Quantity = request.Quantity;
        item.Unit = request.Unit;

        await dbContext.SaveChangesAsync(cancellationToken);

        return item.Adapt<ShoppingItemResponse>();
    }

    public async Task<bool> DeleteShoppingItem(
        Guid shoppingListId,
        Guid itemId,
        CancellationToken cancellationToken = default)
    {
        var item = await shoppingItemRepository.GetByIdAsync(itemId, cancellationToken: cancellationToken);
        if (item is null || item.ShoppingListId != shoppingListId) return false;

        await shoppingItemRepository.DeleteAsync(itemId, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);

        return true;
    }

    public async Task<bool> CompletePurchase(
        Guid shoppingListId,
        CompleteShoppingPurchaseRequest request,
        CancellationToken cancellationToken = default)
    {
        var itemIds = request.ItemIds.Distinct().ToList();

        var items = await shoppingItemRepository.GetByIdsAsync(
            shoppingListId, itemIds, trackChanges: true, cancellationToken: cancellationToken);
        if (items.Count != itemIds.Count) return false;

        await shoppingItemRepository.DeleteRangeAsync(items, cancellationToken);

        if (request.Payment is null)
        {
            await dbContext.SaveChangesAsync(cancellationToken);
            return true;
        }

        var payment = (items, request.Payment).Adapt<CreatePaymentRequest>();

        var createdPayment = await financesFacade.CreatePayment(payment, cancellationToken: cancellationToken);
        return createdPayment is not null;
    }
}