using ITUHomeBoard.Models.Enums;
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
        await SeedShoppingAsync();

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

    private async Task SeedShoppingAsync()
    {
        if (await context.ShoppingLists.AnyAsync()) return;
        logger.LogSeedingShopping();

        ShoppingList list = new() { Id = Guid.NewGuid(), Name = "Domácnost" };

        ShoppingCategory food = new() { Id = Guid.NewGuid(), Name = "Potraviny" };
        ShoppingCategory drugstore = new() { Id = Guid.NewGuid(), Name = "Drogerie" };
        ShoppingCategory other = new() { Id = Guid.NewGuid(), Name = "Ostatní" };

        ShoppingItem Item(ShoppingCategory category, string name, decimal quantity, ShoppingUnit unit) => new()
        {
            Id = Guid.NewGuid(),
            ShoppingListId = list.Id,
            ShoppingCategoryId = category.Id,
            Name = name,
            Quantity = quantity,
            Unit = unit,
        };

        await context.ShoppingLists.AddAsync(list);
        await context.ShoppingCategories.AddRangeAsync(food, drugstore, other);
        await context.ShoppingItems.AddRangeAsync(
            Item(food, "Mléko", 2, ShoppingUnit.Liter),
            Item(food, "Chléb", 1, ShoppingUnit.Piece),
            Item(food, "Vejce", 10, ShoppingUnit.Piece),
            Item(food, "Káva", 250, ShoppingUnit.Gram),
            Item(drugstore, "Toaletní papír", 8, ShoppingUnit.Roll),
            Item(drugstore, "Prostředek na nádobí", 1, ShoppingUnit.Piece),
            Item(other, "Baterie AA", 1, ShoppingUnit.Package));
    }
}