// Author: Matěj Souček (xsoucem00)

using System.Text.Json.Serialization;

namespace ITUHomeBoard.Models.Enums;

[JsonConverter(typeof(JsonStringEnumConverter<ShoppingUnit>))]
public enum ShoppingUnit
{
    Piece,
    Gram,
    Kilogram,
    Milliliter,
    Liter,
    Package,
    Roll
}