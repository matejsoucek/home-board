// Author: Matěj Souček (xsoucem00)

using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

namespace ITUHomeBoard.Models.Repositories;

public sealed class ShoppingCategoryRepository(ItuHomeBoardDbContext dbContext)
    : Repository<ShoppingCategory>(dbContext), IShoppingCategoryRepository
{
}