// Author: team

using ITUHomeBoard.Models.Enums;
using ITUHomeBoard.Models.Repositories;
using ITUHomeBoard.Models.Repositories.Interfaces;
using ITUHomeBoard.Utils;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

using Npgsql.EntityFrameworkCore.PostgreSQL.Infrastructure;

namespace ITUHomeBoard.Models.Configuration;

public static class ModelsInstaller
{
    public static IServiceCollection InstallModelsServices(this IServiceCollection services)
    {
        services.AddDbContext<ItuHomeBoardDbContext>(optionsAction: options =>
        {
            var host = EnvReader.GetEnv("POSTGRES_HOST");
            var port = EnvReader.GetEnv("POSTGRES_PORT");
            var db = EnvReader.GetEnv("POSTGRES_DB");
            var password = EnvReader.GetEnv("POSTGRES_PASSWORD");
            var user = EnvReader.GetEnv("POSTGRES_USER");

            options.UseNpgsql(
                connectionString: $"Host={host};Port={port};Database={db};Username={user};Password={password}",
                npgsqlOptionsAction: o => o.ConfigureOptions()
            );
        });

        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IPaymentRepository, PaymentRepository>();
        services.AddScoped<IPaymentShareRepository, PaymentShareRepository>();

        services.AddScoped<IShoppingCategoryRepository, ShoppingCategoryRepository>();
        services.AddScoped<IShoppingListRepository, ShoppingListRepository>();
        services.AddScoped<IShoppingItemRepository, ShoppingItemRepository>();

        services.AddScoped<IKanbanColumnRepository, KanbanColumnRepository>();
        services.AddScoped<IKanbanTaskRepository, KanbanTaskRepository>();

        services.AddScoped<ICalendarEventRepository, CalendarEventRepository>();

        return services;
    }

    public static NpgsqlDbContextOptionsBuilder ConfigureOptions(this NpgsqlDbContextOptionsBuilder options)
    {
        options
            .MapEnum<UserGender>()
            .MapEnum<ShoppingUnit>()
            .MapEnum<PaymentCategory>();

        return options;
    }
}