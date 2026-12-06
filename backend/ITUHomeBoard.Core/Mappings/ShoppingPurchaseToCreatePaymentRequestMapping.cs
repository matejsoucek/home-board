// Author: Matěj Souček (xsoucem00)

using ITUHomeBoard.Core.Models.Requests.Finances;
using ITUHomeBoard.Core.Models.Requests.ShoppingItems;
using ITUHomeBoard.Models.Enums;
using ITUHomeBoard.Models.Models;

using Mapster;

namespace ITUHomeBoard.Core.Mappings;

public static class ShoppingPurchaseToCreatePaymentRequestMapping
{
    private const int PaymentNameMaxLength = 150;

    public static void Configure()
    {
        TypeAdapterConfig<(List<ShoppingItem> Items, ShoppingPurchasePaymentRequest Payment), CreatePaymentRequest>.NewConfig()
            .Map(dest => dest.Name, src => CreatePaymentName(src.Item1))
            .Map(dest => dest.TotalAmount, src => src.Item2.TotalAmount)
            .Map(dest => dest.PaidById, src => src.Item2.PaidById)
            .Map(dest => dest.UserIds, src => src.Item2.UserIds)
            .Map(dest => dest.Category, src => PaymentCategory.Food);
    }

    private static string CreatePaymentName(List<ShoppingItem> items)
    {
        var names = items.Select(item => item.Name).ToList();
        var summary = names.Count <= 3
            ? string.Join(", ", names)
            : $"{string.Join(", ", names.Take(3))} a {names.Count - 3} další";

        var name = $"Nákup: {summary}";
        return name.Length <= PaymentNameMaxLength ? name : name[..PaymentNameMaxLength];
    }
}