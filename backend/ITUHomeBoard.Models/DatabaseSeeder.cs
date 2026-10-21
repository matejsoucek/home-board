using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Utils.LoggerMessages;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace ITUHomeBoard.Models;

public sealed class DatabaseSeeder(
    ILogger<DatabaseSeeder> logger, 
    ItuHomeBoardDbContext context)
{
    public async Task SeedAsync()
    {
        await SeedUsersAsync();
        
        await context.SaveChangesAsync();
    }

    private async Task SeedUsersAsync()
    {
        if (await context.Users.AnyAsync()) return;
        logger.LogSeedingUsers();

        UserEntity user = new()
        {
            Id = Guid.NewGuid(),
            Email = "admin@example.com",
            DisplayName = "Administrator",
            Name = "John",
            Surname = "Doe",
            Username = "Admin",
        };
        
        await context.Users.AddAsync(user);
    }
}