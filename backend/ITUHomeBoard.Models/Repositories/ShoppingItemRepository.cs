using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Microsoft.EntityFrameworkCore;

namespace ITUHomeBoard.Models.Repositories;

public sealed class ShoppingItemRepository(ItuHomeBoardDbContext dbContext)
    : Repository<ShoppingItem>(dbContext), IShoppingItemRepository
{
    public Task<List<ShoppingItem>> GetByShoppingListIdAsync(
        Guid shoppingListId,
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
    {
        var query = trackChanges ? DbSet : DbSet.AsNoTracking();

        return query
            .Where(item => item.ShoppingListId == shoppingListId)
            .ToListAsync(cancellationToken);
    }
}