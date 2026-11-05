// Author: Filip Vondrák (xvondr00)

using System.Text.Json.Serialization;

namespace ITUHomeBoard.Models.Enums;

[JsonConverter(typeof(JsonStringEnumConverter<PaymentCategory>))]
public enum PaymentCategory
{
    Food,
    Housing,
    Utilities,
    Entertainment,
    Transport,
    Health,
    Services,
    Other
}