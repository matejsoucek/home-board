// Author: Matěj Souček (xsoucem00)

using ITUHomeBoard.Core.Models.Responses.Generic;
using ITUHomeBoard.Models.Models;

using Mapster;

namespace ITUHomeBoard.Core.Mappings;

public static class ShoppingListToShoppingListResponseMapping
{
    public static void Configure()
    {
        TypeAdapterConfig<ShoppingList, ShoppingListResponse>.NewConfig()
            .Map(dest => dest.Id, src => src.Id)
            .Map(dest => dest.Name, src => src.Name);
    }
}