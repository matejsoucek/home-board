// Author: Matěj Souček (xsoucem00)

using ITUHomeBoard.Core.Models.Responses.Generic;
using ITUHomeBoard.Models.Models;

using Mapster;

namespace ITUHomeBoard.Core.Mappings;

public static class ShoppingCategoryToShoppingCategoryResponseMapping
{
    public static void Configure()
    {
        TypeAdapterConfig<ShoppingCategory, ShoppingCategoryResponse>.NewConfig()
            .Map(dest => dest.Id, src => src.Id)
            .Map(dest => dest.Name, src => src.Name);
    }
}