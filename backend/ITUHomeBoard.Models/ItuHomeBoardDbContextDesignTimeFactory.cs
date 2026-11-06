// Author: Filip Vondrák (xvondr00)

using ITUHomeBoard.Models.Configuration;
using ITUHomeBoard.Utils;

using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace ITUHomeBoard.Models;

public class ItuHomeBoardDbContextDesignTimeFactory : IDesignTimeDbContextFactory<ItuHomeBoardDbContext>
{
    public ItuHomeBoardDbContext CreateDbContext(string[] args)
    {
        var host = EnvReader.GetEnv("POSTGRES_HOST");
        var port = EnvReader.GetEnv("POSTGRES_PORT");
        var db = EnvReader.GetEnv("POSTGRES_DB");
        var password = EnvReader.GetEnv("POSTGRES_PASSWORD");
        var user = EnvReader.GetEnv("POSTGRES_USER");
        var optionsBuilder = new DbContextOptionsBuilder<ItuHomeBoardDbContext>();
        optionsBuilder.UseNpgsql(
            connectionString: $"Host={host};Port={port};Database={db};Username={user};Password={password}",
            npgsqlOptionsAction: o => o.ConfigureOptions()
        );
        return new ItuHomeBoardDbContext(optionsBuilder.Options);
    }

}