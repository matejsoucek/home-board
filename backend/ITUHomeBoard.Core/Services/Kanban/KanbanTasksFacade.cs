// Author: xbondao00

using ITUHomeBoard.Core.Models.Requests.Kanban;
using ITUHomeBoard.Core.Models.Responses.Kanban;
using ITUHomeBoard.Models;
using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Mapster;

namespace ITUHomeBoard.Core.Services.Kanban;

public sealed class KanbanTasksFacade(
    IKanbanTaskRepository taskRepository,
    IKanbanColumnRepository columnRepository,
    IUserRepository userRepository,
    ItuHomeBoardDbContext dbContext)
{
    public async Task<KanbanTaskResponse?> GetTask(
        Guid taskId,
        CancellationToken cancellationToken = default)
    {
        var task = await taskRepository.GetDetailAsync(taskId, cancellationToken: cancellationToken);
        return task?.Adapt<KanbanTaskResponse>();
    }

    public async Task<KanbanTaskResponse?> CreateTask(
        CreateKanbanTaskRequest request,
        CancellationToken cancellationToken = default)
    {
        var column = await columnRepository.GetByIdAsync(request.ColumnId, cancellationToken: cancellationToken);
        if (column is null) return null;

        var assigneeIds = request.AssigneeIds.Distinct().ToList();
        if (!await UsersExist([request.CreatedById, .. assigneeIds], cancellationToken)) return null;

        var columnTasks = await taskRepository.GetByColumnIdAsync(request.ColumnId, cancellationToken: cancellationToken);

        var task = new KanbanTask
        {
            Id = Guid.NewGuid(),
            ColumnId = request.ColumnId,
            Title = request.Title.Trim(),
            Description = NormalizeDescription(request.Description),
            CreatedById = request.CreatedById,
            Deadline = ToUtc(request.Deadline),
            Weight = request.Weight,
            Price = request.Price,
            Position = columnTasks.Count,
            CompletedAt = column.IsDone ? DateTime.UtcNow : null,
        };

        foreach (var userId in assigneeIds)
        {
            task.Assignees.Add(CreateAssignee(task.Id, userId));
        }

        await taskRepository.InsertAsync(task, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);

        return await GetTask(task.Id, cancellationToken);
    }

    public async Task<KanbanTaskResponse?> UpdateTask(
        Guid taskId,
        UpdateKanbanTaskRequest request,
        CancellationToken cancellationToken = default)
    {
        var task = await taskRepository.GetDetailAsync(taskId, trackChanges: true, cancellationToken);
        if (task is null) return null;

        var assigneeIds = request.AssigneeIds.Distinct().ToList();
        if (!await UsersExist(assigneeIds, cancellationToken)) return null;

        task.Title = request.Title.Trim();
        task.Description = NormalizeDescription(request.Description);
        task.Deadline = ToUtc(request.Deadline);
        task.Weight = request.Weight;
        task.Price = request.Price;

        task.Assignees.RemoveAll(assignee => !assigneeIds.Contains(assignee.UserId));

        foreach (var userId in assigneeIds.Where(id => task.Assignees.TrueForAll(assignee => assignee.UserId != id)))
        {
            task.Assignees.Add(CreateAssignee(task.Id, userId));
        }

        await dbContext.SaveChangesAsync(cancellationToken);

        return await GetTask(task.Id, cancellationToken);
    }

    public async Task<KanbanTaskResponse?> MoveTask(
        Guid taskId,
        MoveKanbanTaskRequest request,
        CancellationToken cancellationToken = default)
    {
        var task = await taskRepository.GetByIdAsync(taskId, trackChanges: true, cancellationToken);
        if (task is null || task.IsArchived) return null;

        var targetColumn = await columnRepository.GetByIdAsync(request.ColumnId, cancellationToken: cancellationToken);
        if (targetColumn is null) return null;

        var sourceTasks = await taskRepository.GetByColumnIdAsync(task.ColumnId, trackChanges: true, cancellationToken);
        sourceTasks.RemoveAll(columnTask => columnTask.Id == taskId);

        var targetTasks = task.ColumnId == request.ColumnId
            ? sourceTasks
            : await taskRepository.GetByColumnIdAsync(request.ColumnId, trackChanges: true, cancellationToken);

        task.ColumnId = request.ColumnId;
        task.CompletedAt = targetColumn.IsDone ? task.CompletedAt ?? DateTime.UtcNow : null;
        targetTasks.Insert(Math.Clamp(request.Position, 0, targetTasks.Count), task);

        Reindex(sourceTasks);
        Reindex(targetTasks);

        await dbContext.SaveChangesAsync(cancellationToken);

        return await GetTask(task.Id, cancellationToken);
    }

    public async Task<List<KanbanTaskResponse>> GetArchivedTasks(
        CancellationToken cancellationToken = default)
    {
        var tasks = await taskRepository.GetArchivedAsync(cancellationToken);
        return tasks.Adapt<List<KanbanTaskResponse>>();
    }

    public async Task<KanbanTaskResponse?> ArchiveTask(
        Guid taskId,
        ArchiveKanbanTaskRequest request,
        CancellationToken cancellationToken = default)
    {
        var task = await taskRepository.GetByIdAsync(taskId, trackChanges: true, cancellationToken);
        if (task is null) return null;

        if (task.IsArchived != request.IsArchived)
        {
            var columnTasks = await taskRepository.GetByColumnIdAsync(task.ColumnId, trackChanges: true, cancellationToken);

            if (request.IsArchived)
            {
                columnTasks.RemoveAll(columnTask => columnTask.Id == taskId);
                task.IsArchived = true;
                task.ArchivedAt = DateTime.UtcNow;
            }
            else
            {
                var column = await columnRepository.GetByIdAsync(task.ColumnId, cancellationToken: cancellationToken);
                task.IsArchived = false;
                task.ArchivedAt = null;
                task.CompletedAt = column?.IsDone == true ? DateTime.UtcNow : null;
                columnTasks.Add(task);
            }

            Reindex(columnTasks);
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        return await GetTask(task.Id, cancellationToken);
    }

    public async Task<int?> ArchiveColumnTasks(
        Guid columnId,
        CancellationToken cancellationToken = default)
    {
        var column = await columnRepository.GetByIdAsync(columnId, cancellationToken: cancellationToken);
        if (column is null) return null;

        var tasks = await taskRepository.GetByColumnIdAsync(columnId, trackChanges: true, cancellationToken);
        Archive(tasks, DateTime.UtcNow);

        await dbContext.SaveChangesAsync(cancellationToken);

        return tasks.Count;
    }

    internal static void Archive(IEnumerable<KanbanTask> tasks, DateTime archivedAt)
    {
        foreach (var task in tasks)
        {
            task.IsArchived = true;
            task.ArchivedAt = archivedAt;
        }
    }

    public async Task<bool> DeleteTask(
        Guid taskId,
        CancellationToken cancellationToken = default)
    {
        var task = await taskRepository.GetByIdAsync(taskId, cancellationToken: cancellationToken);
        if (task is null) return false;

        var columnTasks = await taskRepository.GetByColumnIdAsync(task.ColumnId, trackChanges: true, cancellationToken);
        columnTasks.RemoveAll(columnTask => columnTask.Id == taskId);

        await taskRepository.DeleteAsync(taskId, cancellationToken);
        Reindex(columnTasks);

        await dbContext.SaveChangesAsync(cancellationToken);

        return true;
    }

    internal static void Reindex(List<KanbanTask> tasks)
    {
        for (var index = 0; index < tasks.Count; index++)
        {
            tasks[index].Position = index;
        }
    }

    private async Task<bool> UsersExist(List<Guid> userIds, CancellationToken cancellationToken)
    {
        var users = await userRepository.GetAllAsync(cancellationToken: cancellationToken);
        var activeUserIds = users
            .Where(user => user.RemovedAtDate == null)
            .Select(user => user.Id)
            .ToHashSet();

        return userIds.TrueForAll(activeUserIds.Contains);
    }

    private static KanbanTaskAssignee CreateAssignee(Guid taskId, Guid userId) => new()
    {
        TaskId = taskId,
        UserId = userId,
    };

    private static string? NormalizeDescription(string? description) =>
        string.IsNullOrWhiteSpace(description) ? null : description.Trim();

    private static DateTime? ToUtc(DateTime? value) => value?.Kind switch
    {
        null => null,
        DateTimeKind.Utc => value,
        DateTimeKind.Local => value.Value.ToUniversalTime(),
        _ => DateTime.SpecifyKind(value.Value, DateTimeKind.Utc),
    };
}