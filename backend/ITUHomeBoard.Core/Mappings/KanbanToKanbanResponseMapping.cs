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
            .Map(dest => dest.DisplayName, src => src.DisplayName);

        TypeAdapterConfig<KanbanTask, KanbanTaskResponse>.NewConfig()
            .Map(dest => dest.Id, src => src.Id)
            .Map(dest => dest.Title, src => src.Title)
            .Map(dest => dest.Description, src => src.Description)
            .Map(dest => dest.CreatedBy, src => src.CreatedBy)
            .Map(dest => dest.CreatedAt, src => src.CreatedAt);
    }
}