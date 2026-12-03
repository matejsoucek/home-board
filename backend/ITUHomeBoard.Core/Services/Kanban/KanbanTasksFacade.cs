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
        var creator = await userRepository.GetByIdAsync(request.CreatedById, cancellationToken: cancellationToken);
        if (creator is null || creator.RemovedAtDate is not null) return null;

        var task = new KanbanTask
        {
            Id = Guid.NewGuid(),
            Title = request.Title.Trim(),
            Description = NormalizeDescription(request.Description),
            CreatedById = request.CreatedById,
        };

        await taskRepository.InsertAsync(task, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);

        return await GetTask(task.Id, cancellationToken);
    }

    public async Task<KanbanTaskResponse?> UpdateTask(
        Guid taskId,
        UpdateKanbanTaskRequest request,
        CancellationToken cancellationToken = default)
    {
        var task = await taskRepository.GetByIdAsync(taskId, trackChanges: true, cancellationToken);
        if (task is null) return null;

        task.Title = request.Title.Trim();
        task.Description = NormalizeDescription(request.Description);

        await dbContext.SaveChangesAsync(cancellationToken);

        return await GetTask(task.Id, cancellationToken);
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

    private static string? NormalizeDescription(string? description) =>
        string.IsNullOrWhiteSpace(description) ? null : description.Trim();
}