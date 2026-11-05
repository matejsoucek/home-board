using ITUHomeBoard.Core.Models.Responses.Finances;
using ITUHomeBoard.Models.Models;

using Mapster;

namespace ITUHomeBoard.Core.Mappings;

public static class UserToUserBalanceResponseMapping
{
    public static void Configure()
    {
        // Mapping for the list
        TypeAdapterConfig<(UserEntity User, decimal Balance, List<(UserEntity OtherUser, decimal Amount)> Debts), UserBalanceResponse>.NewConfig()
            .Map(dest => dest.Id, src => src.User.Id)
            .Map(dest => dest.Username, src => src.User.Username)
            .Map(dest => dest.DisplayName, src => src.User.DisplayName)
            .Map(dest => dest.Name, src => src.User.Name)
            .Map(dest => dest.Surname, src => src.User.Surname)
            .Map(dest => dest.Email, src => src.User.Email)
            .Map(dest => dest.ProfilePictureUrl, src => src.User.ProfilePictureUrl)
            .Map(dest => dest.Balance, src => src.Balance);

        // Mapping for the detailed view (inherits rule 1 and adds RelatedDebts)
        TypeAdapterConfig<(UserEntity User, decimal Balance, List<(UserEntity OtherUser, decimal Amount)> Debts), UserBalanceDetailResponse>.NewConfig()
            .Inherits<(UserEntity User, decimal Balance, List<(UserEntity OtherUser, decimal Amount)> Debts), UserBalanceResponse>()
            .Map(dest => dest.RelatedDebts, src => src.Debts);

        // Mapping for individual debt items
        TypeAdapterConfig<(UserEntity OtherUser, decimal Amount), UserDebtResponse>.NewConfig()
            .Map(dest => dest.UserId, src => src.OtherUser.Id)
            .Map(dest => dest.Username, src => src.OtherUser.Username)
            .Map(dest => dest.DisplayName, src => src.OtherUser.DisplayName)
            .Map(dest => dest.ProfilePictureUrl, src => src.OtherUser.ProfilePictureUrl)
            .Map(dest => dest.Amount, src => src.Amount);
    }
}