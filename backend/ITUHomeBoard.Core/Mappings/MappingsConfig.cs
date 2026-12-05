// Author: team

namespace ITUHomeBoard.Core.Mappings;

public static class MappingsConfig
{
    public static void Configure()
    {
        UserToUserResponseMapping.Configure();
        ShoppingCategoryToShoppingCategoryResponseMapping.Configure();
        ShoppingListToShoppingListResponseMapping.Configure();
        ShoppingItemToShoppingItemResponseMapping.Configure();
        ShoppingPurchaseToCreatePaymentRequestMapping.Configure();
        PaymentToPaymentResponseMapping.Configure();
        UserToUserBalanceResponseMapping.Configure();
        KanbanToKanbanResponseMapping.Configure();

        CalendarEventToCalendarEventResponseMapping.Configure();
    }
}