// Author: xbondao00

using ITUHomeBoard.Core.Models.Responses.Kanban;
using ITUHomeBoard.Models;
using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Mapster;

namespace ITUHomeBoard.Core.Services.Kanban;

public sealed class KanbanBoardFacade(
    IKanbanColumnRepository columnRepository,
    IKanbanTaskRepository taskRepository,
    IUserRepository userRepository,
    ItuHomeBoardDbContext dbContext)
{
    private static readonly string[] DefaultColumnNames = ["K udělání", "Probíhá", "Hotovo"];

    public async Task<List<KanbanColumnResponse>> GetBoard(CancellationToken cancellationToken = default)
    {
        await ArchiveExpiredTasks(cancellationToken);

        var columns = await columnRepository.GetBoardAsync(cancellationToken);

        if (columns.Count == 0)
        {
            await CreateDefaultColumns(cancellationToken);
            columns = await columnRepository.GetBoardAsync(cancellationToken);
        }

        return columns.Adapt<List<KanbanColumnResponse>>();
    }

    public async Task<List<KanbanUserResponse>> GetMembers(CancellationToken cancellationToken = default)
    {
        var users = await userRepository.GetAllAsync(cancellationToken: cancellationToken);

        return users
            .Where(user => user.RemovedAtDate == null)
            .OrderBy(user => user.DisplayName)
            .Adapt<List<KanbanUserResponse>>();
    }

    private async Task ArchiveExpiredTasks(CancellationToken cancellationToken)
    {
        var columns = await columnRepository.GetOrderedAsync(cancellationToken: cancellationToken);
        var doneColumn = columns.Find(column => column.IsDone && column.AutoArchiveAfterMinutes.HasValue);
        if (doneColumn is null) return;

        var now = DateTime.UtcNow;
        var threshold = now.AddMinutes(-doneColumn.AutoArchiveAfterMinutes!.Value);
        var tasks = await taskRepository.GetByColumnIdAsync(doneColumn.Id, trackChanges: true, cancellationToken);
        var expired = tasks.Where(task => task.CompletedAt <= threshold).ToList();
        if (expired.Count == 0) return;

        KanbanTasksFacade.Archive(expired, now);
        tasks.RemoveAll(expired.Contains);
        KanbanTasksFacade.Reindex(tasks);

        await dbContext.SaveChangesAsync(cancellationToken);
    }

    private async Task CreateDefaultColumns(CancellationToken cancellationToken)
    {
        var columns = DefaultColumnNames.Select((name, index) => new KanbanColumn
        {
            Id = Guid.NewGuid(),
            Name = name,
            Position = index,
            IsDone = index == DefaultColumnNames.Length - 1,
        });

        await columnRepository.InsertRangeAsync(columns, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
    }
}