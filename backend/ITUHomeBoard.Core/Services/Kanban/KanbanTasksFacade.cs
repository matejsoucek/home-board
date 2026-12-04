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
    IUserRepository userRepository,
    ItuHomeBoardDbContext dbContext)
{
    public async Task<List<KanbanTaskResponse>> GetTasks(
        CancellationToken cancellationToken = default)
    {
        var tasks = await taskRepository.GetListAsync(cancellationToken);
        return tasks.Adapt<List<KanbanTaskResponse>>();
    }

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
        var assigneeIds = request.AssigneeIds.Distinct().ToList();
        if (!await UsersExist([request.CreatedById, .. assigneeIds], cancellationToken)) return null;

        var task = new KanbanTask
        {
            Id = Guid.NewGuid(),
            Title = request.Title.Trim(),
            Description = NormalizeDescription(request.Description),
            CreatedById = request.CreatedById,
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

        task.Assignees.RemoveAll(assignee => !assigneeIds.Contains(assignee.UserId));

        foreach (var userId in assigneeIds.Where(id => task.Assignees.TrueForAll(assignee => assignee.UserId != id)))
        {
            task.Assignees.Add(CreateAssignee(task.Id, userId));
        }

        await dbContext.SaveChangesAsync(cancellationToken);

        return await GetTask(task.Id, cancellationToken);
    }

    public async Task<bool> CompleteTask(
        Guid taskId,
        CancellationToken cancellationToken = default)
    {
        var task = await taskRepository.GetByIdAsync(taskId, trackChanges: true, cancellationToken);
        if (task is null) return false;

        task.CompletedAt ??= DateTime.UtcNow;
        await dbContext.SaveChangesAsync(cancellationToken);

        return true;
    }

    public async Task<bool> DeleteTask(
        Guid taskId,
        CancellationToken cancellationToken = default)
    {
        var task = await taskRepository.GetByIdAsync(taskId, cancellationToken: cancellationToken);
        if (task is null) return false;

        await taskRepository.DeleteAsync(taskId, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);

        return true;
    }

    private async Task<bool> UsersExist(List<Guid> userIds, CancellationToken cancellationToken)
    {
        if (userIds.Count == 0) return true;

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
}