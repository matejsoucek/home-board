// Author: Matěj Souček (xsoucem00)

using ITUHomeBoard.Core.Models.Requests.ShoppingLists;
using ITUHomeBoard.Core.Models.Responses.Generic;
using ITUHomeBoard.Models;
using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Mapster;

namespace ITUHomeBoard.Core.Services.ShoppingLists;

public sealed class ShoppingListsFacade(
    IShoppingListRepository shoppingListRepository,
    ItuHomeBoardDbContext dbContext)
{
    public async Task<List<ShoppingListResponse>> GetShoppingLists(
        CancellationToken cancellationToken = default)
    {
        var lists = await shoppingListRepository.GetAllAsync(cancellationToken: cancellationToken);
        return lists.Adapt<List<ShoppingListResponse>>();
    }

    public async Task<ShoppingListResponse> CreateShoppingList(
        CreateShoppingListRequest request,
        CancellationToken cancellationToken = default)
    {
        var list = new ShoppingList
        {
            Id = Guid.NewGuid(),
            Name = request.Name.Trim()
        };

        await shoppingListRepository.InsertAsync(list, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);

        return list.Adapt<ShoppingListResponse>();
    }
}