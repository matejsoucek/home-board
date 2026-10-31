// Author: Matěj Souček (xsoucem00)

using ITUHomeBoard.Core.Models.Requests.ShoppingCategories;
using ITUHomeBoard.Core.Models.Responses.Generic;
using ITUHomeBoard.Models;
using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Mapster;

namespace ITUHomeBoard.Core.Services.ShoppingCategories;

public sealed class ShoppingCategoriesFacade(
    IShoppingCategoryRepository shoppingCategoryRepository,
    ItuHomeBoardDbContext dbContext)
{
    public async Task<List<ShoppingCategoryResponse>> GetShoppingCategories()
    {
        var categories = await shoppingCategoryRepository.GetAllAsync();
        return categories.Adapt<List<ShoppingCategoryResponse>>();
    }

    public async Task<ShoppingCategoryResponse> CreateShoppingCategory(
        CreateShoppingCategoryRequest request,
        CancellationToken cancellationToken = default)
    {
        var category = new ShoppingCategory
        {
            Id = Guid.NewGuid(),
            Name = request.Name.Trim()
        };

        await shoppingCategoryRepository.InsertAsync(category, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);

        return category.Adapt<ShoppingCategoryResponse>();
    }
}