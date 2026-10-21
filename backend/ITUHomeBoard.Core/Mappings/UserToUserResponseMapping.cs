using ITUHomeBoard.Core.Models.Responses.Generic;
using ITUHomeBoard.Models.Models;

using Mapster;

namespace ITUHomeBoard.Core.Mappings;

public static class UserToUserResponseMapping
{
    public static void Configure()
    {
        TypeAdapterConfig<UserEntity, UserResponse>.NewConfig()
            .Map(dest => dest.Id, src => src.Id)
            .Map(dest => dest.Username, src => src.Username)
            .Map(dest => dest.Email, src => src.Email);
    }
}