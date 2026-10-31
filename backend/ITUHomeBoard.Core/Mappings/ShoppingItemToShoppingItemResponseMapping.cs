// Author: Matěj Souček (xsoucem00)

using ITUHomeBoard.Core.Models.Responses.Generic;
using ITUHomeBoard.Models.Models;

using Mapster;

namespace ITUHomeBoard.Core.Mappings;

public static class ShoppingItemToShoppingItemResponseMapping
{
    public static void Configure()
    {
        TypeAdapterConfig<ShoppingItem, ShoppingItemResponse>.NewConfig()
            .Map(dest => dest.Id, src => src.Id)
            .Map(dest => dest.ShoppingListId, src => src.ShoppingListId)
            .Map(dest => dest.ShoppingCategoryId, src => src.ShoppingCategoryId)
            .Map(dest => dest.Name, src => src.Name)
            .Map(dest => dest.Quantity, src => src.Quantity)
            .Map(dest => dest.Unit, src => src.Unit);
    }
}