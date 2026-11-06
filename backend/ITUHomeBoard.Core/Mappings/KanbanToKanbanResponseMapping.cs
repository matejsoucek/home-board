// Author: xbondao00

using ITUHomeBoard.Core.Models.Responses.Kanban;
using ITUHomeBoard.Models.Models;

using Mapster;

namespace ITUHomeBoard.Core.Mappings;

public static class KanbanToKanbanResponseMapping
{
    public static void Configure()
    {
        TypeAdapterConfig<UserEntity, KanbanUserResponse>.NewConfig()
            .Map(dest => dest.Id, src => src.Id)
            .Map(dest => dest.Username, src => src.Username)
            .Map(dest => dest.DisplayName, src => src.DisplayName)
            .Map(dest => dest.ProfilePictureUrl, src => src.ProfilePictureUrl);

        TypeAdapterConfig<KanbanTask, KanbanTaskResponse>.NewConfig()
            .Map(dest => dest.Id, src => src.Id)
            .Map(dest => dest.ColumnId, src => src.ColumnId)
            .Map(dest => dest.Title, src => src.Title)
            .Map(dest => dest.Description, src => src.Description)
            .Map(dest => dest.CreatedBy, src => src.CreatedBy)
            .Map(dest => dest.Assignees, src => src.Assignees
                .Where(assignee => assignee.User != null)
                .Select(assignee => assignee.User!)
                .OrderBy(user => user.DisplayName)
                .ToList())
            .Map(dest => dest.Deadline, src => src.Deadline)
            .Map(dest => dest.Weight, src => src.Weight)
            .Map(dest => dest.Price, src => src.Price)
            .Map(dest => dest.Position, src => src.Position)
            .Map(dest => dest.CreatedAt, src => src.CreatedAt)
            .Map(dest => dest.CompletedAt, src => src.CompletedAt)
            .Map(dest => dest.IsArchived, src => src.IsArchived)
            .Map(dest => dest.ArchivedAt, src => src.ArchivedAt);

        TypeAdapterConfig<KanbanColumn, KanbanColumnResponse>.NewConfig()
            .Map(dest => dest.Id, src => src.Id)
            .Map(dest => dest.Name, src => src.Name)
            .Map(dest => dest.Position, src => src.Position)
            .Map(dest => dest.IsDone, src => src.IsDone)
            .Map(dest => dest.AutoArchiveAfterMinutes, src => src.AutoArchiveAfterMinutes)
            .Map(dest => dest.Tasks, src => src.Tasks.OrderBy(task => task.Position).ToList());
    }
}