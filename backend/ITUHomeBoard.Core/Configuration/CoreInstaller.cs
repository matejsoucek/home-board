// Author: team

using ITUHomeBoard.Core.Mappings;
using ITUHomeBoard.Core.Services.CalendarEvents;
using ITUHomeBoard.Core.Services.Finances;
using ITUHomeBoard.Core.Services.Kanban;
using ITUHomeBoard.Core.Services.ShoppingCategories;
using ITUHomeBoard.Core.Services.ShoppingItems;
using ITUHomeBoard.Core.Services.ShoppingLists;
using ITUHomeBoard.Core.Services.Users;

using Mapster;

using Microsoft.Extensions.DependencyInjection;

namespace ITUHomeBoard.Core.Configuration;

public static class CoreInstaller
{
    public static IServiceCollection InstallCoreServices(this IServiceCollection services)
    {
        services.AddMapster();
        MappingsConfig.Configure();
        TypeAdapterConfig.GlobalSettings.Compile();

        // facades
        services.AddScoped<UsersFacade>();
        services.AddScoped<ShoppingCategoriesFacade>();
        services.AddScoped<ShoppingListsFacade>();
        services.AddScoped<ShoppingItemsFacade>();
        services.AddScoped<PaymentService>();
        services.AddScoped<FinancesFacade>();
        services.AddScoped<KanbanBoardFacade>();
        services.AddScoped<KanbanColumnsFacade>();
        services.AddScoped<KanbanTasksFacade>();
        services.AddScoped<CalendarEventsFacade>();

        return services;
    }
}