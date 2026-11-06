// Author: xbondao00

using ITUHomeBoard.Models.Models;

namespace ITUHomeBoard.Models.Repositories.Interfaces;

public interface IKanbanColumnRepository : IRepository<KanbanColumn>
{
    Task<List<KanbanColumn>> GetOrderedAsync(
        bool trackChanges = false,
        CancellationToken cancellationToken = default);

    Task<List<KanbanColumn>> GetBoardAsync(
        CancellationToken cancellationToken = default);

    Task InsertRangeAsync(
        IEnumerable<KanbanColumn> columns,
        CancellationToken cancellationToken = default);
}