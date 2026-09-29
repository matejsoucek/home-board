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
                npgsqlOptionsAction: o => o.ConfigureEnums()
            );
        });
        return services;
    }

    public static NpgsqlDbContextOptionsBuilder ConfigureEnums(this NpgsqlDbContextOptionsBuilder options)
    {
        return options;
    }
}