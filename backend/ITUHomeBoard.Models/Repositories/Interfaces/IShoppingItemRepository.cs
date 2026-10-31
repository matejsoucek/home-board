using ITUHomeBoard.Models.Models;

namespace ITUHomeBoard.Models.Repositories.Interfaces;

public interface IShoppingItemRepository : IRepository<ShoppingItem>
{
    Task<List<ShoppingItem>> GetByShoppingListIdAsync(
        Guid shoppingListId,
        bool trackChanges = false,
        CancellationToken cancellationToken = default);
}