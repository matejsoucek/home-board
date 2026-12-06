// Author: Filip Vondrák (xvondr00)

using ITUHomeBoard.Core.Models.Responses.Finances;
using ITUHomeBoard.Models.Models;

using Mapster;

namespace ITUHomeBoard.Core.Mappings;

public static class PaymentToPaymentResponseMapping
{
    public static void Configure()
    {
        TypeAdapterConfig<PaymentEntity, PaymentResponse>.NewConfig()
            .Map(dest => dest.Id, src => src.Id)
            .Map(dest => dest.Name, src => src.Name)
            .Map(dest => dest.Category, src => src.Category)
            .Map(dest => dest.TotalAmount, src => src.TotalAmount)
            .Map(dest => dest.UserBalance, src => CalculateUserBalance(src))
            .Map(dest => dest.PaidBy, src => src.PaidBy)
            .Map(dest => dest.CreatedAt, src => src.CreatedAt.Date)
            .Map(dest => dest.RemovedAtDate, src => src.RemovedAtDate);

        TypeAdapterConfig<PaymentShareEntity, PaymentShareResponse>.NewConfig()
            .Map(dest => dest.Id, src => src.Id)
            .Map(dest => dest.UserId, src => src.UserId)
            .Map(dest => dest.Username, src => src.User != null ? src.User.Username : string.Empty)
            .Map(dest => dest.DisplayName, src => src.User != null ? src.User.DisplayName : null)
            .Map(dest => dest.ProfilePictureUrl, src => src.User != null ? src.User.ProfilePictureUrl : null)
            .Map(dest => dest.Amount, src => src.Amount);

        TypeAdapterConfig<PaymentEntity, PaymentDetailResponse>.NewConfig()
            .Map(dest => dest.Id, src => src.Id)
            .Map(dest => dest.Name, src => src.Name)
            .Map(dest => dest.Category, src => src.Category)
            .Map(dest => dest.TotalAmount, src => src.TotalAmount)
            .Map(dest => dest.UserBalance, src => CalculateUserBalance(src))
            .Map(dest => dest.PaidBy, src => src.PaidBy)
            .Map(dest => dest.CreatedAt, src => src.CreatedAt.Date)
            .Map(dest => dest.RemovedAtDate, src => src.RemovedAtDate)
            .Map(dest => dest.Shares, src => src.Shares);
    }

    private static decimal? CalculateUserBalance(PaymentEntity payment)
    {
        if (MapContext.Current?.Parameters.GetValueOrDefault("RequestUserId") is Guid requestUserId)
        {
            bool paidByUser = payment.PaidById == requestUserId;
            var paidShare = payment.Shares
                .Where(share => share.UserId == requestUserId)
                .Sum(share => share.Amount);
            return paidByUser ? payment.TotalAmount - paidShare : paidShare;
        }

        return null;
    }
}