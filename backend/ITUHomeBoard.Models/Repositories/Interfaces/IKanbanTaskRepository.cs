// Author: xbondao00

using ITUHomeBoard.Models.Models;

namespace ITUHomeBoard.Models.Repositories.Interfaces;

public interface IKanbanTaskRepository : IRepository<KanbanTask>
{
    Task<KanbanTask?> GetDetailAsync(
        Guid id,
        bool trackChanges = false,
        CancellationToken cancellationToken = default);

    Task<List<KanbanTask>> GetByColumnIdAsync(
        Guid columnId,
        bool trackChanges = false,
        CancellationToken cancellationToken = default);

    Task<List<KanbanTask>> GetArchivedByColumnIdAsync(
        Guid columnId,
        bool trackChanges = false,
        CancellationToken cancellationToken = default);

    Task<List<KanbanTask>> GetArchivedAsync(
        CancellationToken cancellationToken = default);
}