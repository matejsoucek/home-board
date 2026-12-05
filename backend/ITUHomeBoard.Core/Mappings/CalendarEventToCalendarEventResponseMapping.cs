// Author: Mykola Bondar (xbondam00)

using ITUHomeBoard.Core.Models.Responses.Generic;
using ITUHomeBoard.Models.Models;

using Mapster;

namespace ITUHomeBoard.Core.Mappings;

public static class CalendarEventToCalendarEventResponseMapping
{
    public static void Configure()
    {
        TypeAdapterConfig<CalendarEvent, CalendarEventResponse>.NewConfig()
            .Map(dest => dest.ID, src => src.Id)
            .Map(dest => dest.CreatedById, src => src.CreatedById)
            .Map(dest => dest.CreatedByName, src => src.CreatedBy != null ? src.CreatedBy.Username : "Neznámý uživatel")
            .Map(dest => dest.Title, src => src.Title)
            .Map(dest => dest.Description, src => src.Description)
            .Map(dest => dest.StartTime, src => src.StartTime)
            .Map(dest => dest.EndTime, src => src.EndTime);
    }
}