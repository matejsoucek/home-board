// Author: Matěj Souček (xsoucem00)

using ITUHomeBoard.Models.Models;

namespace ITUHomeBoard.Models.Repositories.Interfaces;

public interface IShoppingItemRepository : IRepository<ShoppingItem>
{
    Task<List<ShoppingItem>> GetByShoppingListIdAsync(
        Guid shoppingListId,
        bool trackChanges = false,
        CancellationToken cancellationToken = default);

    Task<List<ShoppingItem>> GetByIdsAsync(
        Guid shoppingListId,
        IReadOnlyCollection<Guid> itemIds,
        bool trackChanges = false,
        CancellationToken cancellationToken = default);

    Task DeleteRangeAsync(
        IEnumerable<ShoppingItem> items,
        CancellationToken cancellationToken = default);
}