// Author: Matěj Souček (xsoucem00)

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

    public Task<List<ShoppingItem>> GetByIdsAsync(
        Guid shoppingListId,
        IReadOnlyCollection<Guid> itemIds,
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
    {
        var query = trackChanges ? DbSet : DbSet.AsNoTracking();

        return query
            .Where(item => item.ShoppingListId == shoppingListId && itemIds.Contains(item.Id))
            .ToListAsync(cancellationToken);
    }

    public Task DeleteRangeAsync(
        IEnumerable<ShoppingItem> items,
        CancellationToken cancellationToken = default)
    {
        DbSet.RemoveRange(items);
        return Task.CompletedTask;
    }
}