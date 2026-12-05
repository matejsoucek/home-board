// Author: xbondao00

using ITUHomeBoard.Models.Models;

namespace ITUHomeBoard.Models.Repositories.Interfaces;

public interface IKanbanTaskRepository : IRepository<KanbanTask>
{
    Task<List<KanbanTask>> GetListAsync(
        bool archived = false,
        bool trackChanges = false,
        CancellationToken cancellationToken = default);

    Task<KanbanTask?> GetDetailAsync(
        Guid id,
        bool trackChanges = false,
        CancellationToken cancellationToken = default);
}