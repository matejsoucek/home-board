// Author: xbondao00

using ITUHomeBoard.Core.Models.Requests.Kanban;
using ITUHomeBoard.Core.Models.Responses.Kanban;
using ITUHomeBoard.Models;
using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Mapster;

namespace ITUHomeBoard.Core.Services.Kanban;

public sealed class KanbanColumnsFacade(
    IKanbanColumnRepository columnRepository,
    IKanbanTaskRepository taskRepository,
    ItuHomeBoardDbContext dbContext)
{
    public async Task<KanbanColumnResponse> CreateColumn(
        CreateKanbanColumnRequest request,
        CancellationToken cancellationToken = default)
    {
        var columns = await columnRepository.GetOrderedAsync(trackChanges: true, cancellationToken);

        var column = new KanbanColumn
        {
            Id = Guid.NewGuid(),
            Name = request.Name.Trim(),
        };

        columns.Insert(Math.Clamp(request.Position ?? columns.Count, 0, columns.Count), column);
        Reindex(columns);

        await columnRepository.InsertAsync(column, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);

        return column.Adapt<KanbanColumnResponse>();
    }

    public async Task<bool> RenameColumn(
        Guid columnId,
        RenameKanbanColumnRequest request,
        CancellationToken cancellationToken = default)
    {
        var column = await columnRepository.GetByIdAsync(columnId, trackChanges: true, cancellationToken);
        if (column is null) return false;

        column.Name = request.Name.Trim();
        await dbContext.SaveChangesAsync(cancellationToken);

        return true;
    }

    public async Task<bool> MarkColumnDone(
        Guid columnId,
        MarkKanbanColumnDoneRequest request,
        CancellationToken cancellationToken = default)
    {
        var columns = await columnRepository.GetOrderedAsync(trackChanges: true, cancellationToken);
        var column = columns.Find(column => column.Id == columnId);
        if (column is null) return false;

        var previousDone = columns.Find(other => other.IsDone);
        var autoArchive = previousDone?.AutoArchiveAfterMinutes;

        foreach (var other in columns)
        {
            var isDone = request.IsDone && other.Id == columnId;
            if (other.IsDone == isDone) continue;

            other.IsDone = isDone;
            other.AutoArchiveAfterMinutes = isDone ? autoArchive : null;
            await SyncCompletedAt(other, cancellationToken);
        }

        await dbContext.SaveChangesAsync(cancellationToken);

        return true;
    }

    public async Task<bool> SetAutoArchive(
        Guid columnId,
        SetKanbanAutoArchiveRequest request,
        CancellationToken cancellationToken = default)
    {
        var column = await columnRepository.GetByIdAsync(columnId, trackChanges: true, cancellationToken);
        if (column is null) return false;

        column.AutoArchiveAfterMinutes = request.Minutes;
        await dbContext.SaveChangesAsync(cancellationToken);

        return true;
    }

    private async Task SyncCompletedAt(KanbanColumn column, CancellationToken cancellationToken)
    {
        var tasks = await taskRepository.GetByColumnIdAsync(column.Id, trackChanges: true, cancellationToken);
        var now = DateTime.UtcNow;

        foreach (var task in tasks)
        {
            task.CompletedAt = column.IsDone ? task.CompletedAt ?? now : null;
        }
    }

    public async Task<bool> MoveColumn(
        Guid columnId,
        MoveKanbanColumnRequest request,
        CancellationToken cancellationToken = default)
    {
        var columns = await columnRepository.GetOrderedAsync(trackChanges: true, cancellationToken);
        var column = columns.Find(column => column.Id == columnId);
        if (column is null) return false;

        columns.Remove(column);
        columns.Insert(Math.Clamp(request.Position, 0, columns.Count), column);
        Reindex(columns);

        await dbContext.SaveChangesAsync(cancellationToken);

        return true;
    }

    public async Task<KanbanColumnDeleteResult> DeleteColumn(
        Guid columnId,
        Guid? targetColumnId,
        CancellationToken cancellationToken = default)
    {
        var columns = await columnRepository.GetOrderedAsync(trackChanges: true, cancellationToken);
        var column = columns.Find(column => column.Id == columnId);
        if (column is null) return KanbanColumnDeleteResult.NotFound;
        if (columns.Count == 1) return KanbanColumnDeleteResult.LastColumn;

        var tasks = await taskRepository.GetByColumnIdAsync(columnId, trackChanges: true, cancellationToken);
        var targetColumn = targetColumnId is null
            ? null
            : columns.Find(target => target.Id == targetColumnId && target.Id != columnId);

        if (tasks.Count > 0)
        {
            if (targetColumnId is null) return KanbanColumnDeleteResult.NotEmpty;
            if (targetColumn is null) return KanbanColumnDeleteResult.TargetNotFound;

            var targetTasks = await taskRepository.GetByColumnIdAsync(targetColumn.Id, trackChanges: true, cancellationToken);
            var now = DateTime.UtcNow;

            foreach (var task in tasks)
            {
                task.ColumnId = targetColumn.Id;
                task.CompletedAt = targetColumn.IsDone ? task.CompletedAt ?? now : null;
                targetTasks.Add(task);
            }

            KanbanTasksFacade.Reindex(targetTasks);
        }

        var archivedTasks = await taskRepository.GetArchivedByColumnIdAsync(columnId, trackChanges: true, cancellationToken);
        var archiveDestination = targetColumn ?? columns.Find(other => other.Id != columnId);

        foreach (var task in archivedTasks)
        {
            task.ColumnId = archiveDestination!.Id;
        }

        columns.Remove(column);
        await columnRepository.DeleteAsync(columnId, cancellationToken);
        Reindex(columns);

        await dbContext.SaveChangesAsync(cancellationToken);

        return KanbanColumnDeleteResult.Deleted;
    }

    private static void Reindex(List<KanbanColumn> columns)
    {
        for (var index = 0; index < columns.Count; index++)
        {
            columns[index].Position = index;
        }
    }
}