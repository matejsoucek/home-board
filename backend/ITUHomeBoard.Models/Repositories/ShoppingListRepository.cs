// Author: Matěj Souček (xsoucem00)

using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

namespace ITUHomeBoard.Models.Repositories;

public sealed class ShoppingListRepository(ItuHomeBoardDbContext dbContext)
    : Repository<ShoppingList>(dbContext), IShoppingListRepository
{
}