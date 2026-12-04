// Author: xbondao00

using ITUHomeBoard.Core.Models.Responses.Kanban;
using ITUHomeBoard.Models.Models;

using Mapster;

namespace ITUHomeBoard.Core.Mappings;

public static class KanbanToKanbanResponseMapping
{
    public static void Configure()
    {
        TypeAdapterConfig<KanbanTask, KanbanTaskResponse>.NewConfig()
            .Map(dest => dest.Assignees, src => src.Assignees
                .Select(assignee => assignee.User!)
                .OrderBy(user => user.DisplayName)
                .ToList());
    }
}