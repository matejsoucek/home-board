// Author: team

using ITUHomeBoard.Models.Enums;
using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;
using ITUHomeBoard.Utils.LoggerMessages;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace ITUHomeBoard.Models;

public sealed class DatabaseSeeder(
    ILogger<DatabaseSeeder> logger,
    ItuHomeBoardDbContext context,
    IUserRepository userRepository,
    IPaymentRepository paymentRepository,
    IPaymentShareRepository paymentShareRepository)
{
    public async Task SeedAsync()
    {
        await SeedUsersAsync();
        await SeedPaymentsAsync();
        await SeedShoppingAsync();
        await SeedKanbanAsync();
    }

    private async Task SeedUsersAsync()
    {
        logger.LogSeedingUsers();

        List<UserEntity> users =
        [
            new()
            {
                Id = Guid.NewGuid(),
                DisplayName = "John Doe",
                Username = "johnd",
                Name = "John",
                Surname = "Doe",
                Email = "john.doe@example.com",
                ProfilePictureUrl = "https://gravatar.com/images/homepage/avatar-01.png",
                Gender = UserGender.Male,
            },
            new()
            {
                Id = Guid.NewGuid(),
                DisplayName = "Jane Smith",
                Username = "janes",
                Name = "Jane",
                Surname = "Smith",
                Email = "jane.smith@example.com",
                ProfilePictureUrl = "https://gravatar.com/images/homepage/avatar-04.png",
                Gender = UserGender.Female,
            },
            new()
            {
                Id = Guid.NewGuid(),
                DisplayName = "Bob Johnson",
                Username = "bobj",
                Name = "Bob",
                Surname = "Johnson",
                Email = "bob.johnson@example.com",
                ProfilePictureUrl = "https://gravatar.com/images/homepage/avatar-02.png",
                Gender = UserGender.Male,
            },
            new()
            {
                Id = Guid.NewGuid(),
                DisplayName = "Alice Williams",
                Username = "alicew",
                Name = "Alice",
                Surname = "Williams",
                Email = "alice.williams@example.com",
                ProfilePictureUrl = "https://gravatar.com/images/homepage/avatar-07.png",
                Gender = UserGender.Female,
            },
        ];

        foreach (var user in users)
        {
            await userRepository.InsertAsync(user);
        }

        await context.SaveChangesAsync();
    }

    private async Task SeedPaymentsAsync()
    {
        var users = await userRepository.GetAllAsync();

        logger.LogSeedingPayments();

        var user1 = users[0]; // John Doe
        var user2 = users[1]; // Jane Smith
        var user3 = users[2]; // Bob Johnson
        var user4 = users[3]; // Alice Williams

        DateTime today = DateTime.UtcNow.Date;

        (string Name, decimal TotalAmount, Guid PaidById, PaymentCategory Category, DateTime CreatedAt, (Guid UserId, decimal Amount)[] Shares)[] paymentDefinitions =
        [
            // Dnes
            (
                "Billa - týdenní nákup",
                516.00m,
                user2.Id,
                PaymentCategory.Food,
                today.AddHours(14).AddMinutes(20),
                [
                    (user1.Id, 172.00m),
                    (user2.Id, 172.00m),
                    (user3.Id, 172.00m),
                ]
            ),
            (
                "Albert - svačina a ovoce",
                346.00m,
                user1.Id,
                PaymentCategory.Food,
                today.AddHours(10).AddMinutes(15),
                [
                    (user1.Id, 86.50m),
                    (user2.Id, 86.50m),
                    (user3.Id, 86.50m),
                    (user4.Id, 86.50m),
                ]
            ),
            (
                "Drogerie - čisticí prostředky",
                65.00m,
                user2.Id,
                PaymentCategory.Housing,
                today.AddHours(8).AddMinutes(45),
                [
                    (user1.Id, 16.25m),
                    (user2.Id, 16.25m),
                    (user3.Id, 16.25m),
                    (user4.Id, 16.25m),
                ]
            ),

            // Včera
            (
                "Kaufland - velký nákup do spíže",
                662.00m,
                user3.Id,
                PaymentCategory.Food,
                today.AddDays(-1).AddHours(18).AddMinutes(10),
                [
                    (user1.Id, 220.00m),
                    (user2.Id, 221.00m),
                    (user3.Id, 221.00m),
                ]
            ),
            (
                "Lékárna - doplňky a lékárnička",
                280.00m,
                user4.Id,
                PaymentCategory.Health,
                today.AddDays(-1).AddHours(11).AddMinutes(30),
                [
                    (user1.Id, 70.00m),
                    (user2.Id, 70.00m),
                    (user3.Id, 70.00m),
                    (user4.Id, 70.00m),
                ]
            ),

            // Před 3 dny
            (
                "Energie a plyn",
                2400.00m,
                user3.Id,
                PaymentCategory.Utilities,
                today.AddDays(-3).AddHours(9).AddMinutes(0),
                [
                    (user1.Id, 600.00m),
                    (user2.Id, 600.00m),
                    (user3.Id, 600.00m),
                    (user4.Id, 600.00m),
                ]
            ),

            // Před 4 dny
            (
                "Internet a televize",
                480.00m,
                user4.Id,
                PaymentCategory.Services,
                today.AddDays(-4).AddHours(13).AddMinutes(40),
                [
                    (user1.Id, 120.00m),
                    (user2.Id, 120.00m),
                    (user3.Id, 120.00m),
                    (user4.Id, 120.00m),
                ]
            ),

            // Před 6 dny
            (
                "Společná pizza a občerstvení",
                750.00m,
                user1.Id,
                PaymentCategory.Entertainment,
                today.AddDays(-6).AddHours(20).AddMinutes(15),
                [
                    (user1.Id, 250.00m),
                    (user2.Id, 250.00m),
                    (user3.Id, 250.00m),
                ]
            ),

            // Před 8 dny
            (
                "MHD jízdenky a parkovné",
                360.00m,
                user2.Id,
                PaymentCategory.Transport,
                today.AddDays(-8).AddHours(16).AddMinutes(5),
                [
                    (user1.Id, 120.00m),
                    (user2.Id, 120.00m),
                    (user4.Id, 120.00m),
                ]
            ),
        ];

        foreach (var def in paymentDefinitions)
        {
            var paymentId = Guid.NewGuid();
            PaymentEntity payment = new()
            {
                Id = paymentId,
                Name = def.Name,
                Category = def.Category,
                TotalAmount = def.TotalAmount,
                PaidById = def.PaidById,
                CreatedAt = def.CreatedAt,
            };

            await paymentRepository.InsertAsync(payment);

            foreach (var (userId, amount) in def.Shares)
            {
                PaymentShareEntity share = new()
                {
                    Id = Guid.NewGuid(),
                    PaymentId = paymentId,
                    UserId = userId,
                    Amount = amount,
                };

                payment.Shares.Add(share);
                await paymentShareRepository.InsertAsync(share);
            }
        }

        await context.SaveChangesAsync();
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

        await context.SaveChangesAsync();
    }

    private async Task SeedKanbanAsync()
    {
        if (await context.KanbanColumns.AnyAsync()) return;
        logger.LogSeedingKanban();

        var users = await userRepository.GetAllAsync();
        DateTime today = DateTime.UtcNow.Date;

        KanbanColumn todo = new() { Id = Guid.NewGuid(), Name = "K udělání", Position = 0 };
        KanbanColumn inProgress = new() { Id = Guid.NewGuid(), Name = "Probíhá", Position = 1 };
        KanbanColumn done = new() { Id = Guid.NewGuid(), Name = "Hotovo", Position = 2, IsDone = true };

        await context.KanbanColumns.AddRangeAsync(todo, inProgress, done);

        (KanbanColumn Column, string Title, string? Description, int CreatedBy, int[] Assignees, DateTime? Deadline, int Weight, decimal? Price)[] taskDefinitions =
        [
            (todo, "Vynést tříděný odpad", "Plasty a papír, kontejnery jsou za domem.", 0, [2], today.AddHours(18), 1, null),
            (todo, "Vymalovat koupelnu", "Koupit barvu a váleček, zakrýt podlahu fólií.", 1, [0, 2], today.AddDays(6).AddHours(10), 5, 1450.00m),
            (todo, "Objednat servis kotle", "Pravidelná roční prohlídka.", 3, [3], today.AddDays(10).AddHours(9), 2, 1800.00m),
            (todo, "Uklidit sklep", null, 0, [], null, 3, null),
            (inProgress, "Velký úklid kuchyně", "Trouba, lednice a digestoř.", 1, [1, 3], today.AddDays(1).AddHours(17), 4, 250.00m),
            (inProgress, "Opravit kapající kohoutek", "Vyměnit těsnění v kuchyni.", 2, [0], today.AddDays(-1).AddHours(12), 2, 120.00m),
            (done, "Zaplatit internet", null, 3, [3], today.AddDays(-2).AddHours(9), 1, 480.00m),
            (done, "Vyměnit žárovku v předsíni", null, 1, [2], today.AddDays(-3).AddHours(19), 1, 89.00m),
        ];

        Dictionary<Guid, int> positions = new()
        {
            [todo.Id] = 0,
            [inProgress.Id] = 0,
            [done.Id] = 0,
        };

        foreach (var def in taskDefinitions)
        {
            KanbanTask task = new()
            {
                Id = Guid.NewGuid(),
                ColumnId = def.Column.Id,
                Title = def.Title,
                Description = def.Description,
                CreatedById = users[def.CreatedBy].Id,
                Deadline = def.Deadline,
                Weight = def.Weight,
                Price = def.Price,
                Position = positions[def.Column.Id]++,
                CompletedAt = def.Column.IsDone ? DateTime.UtcNow.AddHours(-3) : null,
            };

            foreach (var assigneeIndex in def.Assignees)
            {
                task.Assignees.Add(new KanbanTaskAssignee
                {
                    Id = Guid.NewGuid(),
                    TaskId = task.Id,
                    UserId = users[assigneeIndex].Id,
                });
            }

            await context.KanbanTasks.AddAsync(task);
        }

        await context.KanbanTasks.AddAsync(new KanbanTask
        {
            Id = Guid.NewGuid(),
            ColumnId = done.Id,
            Title = "Umýt okna",
            CreatedById = users[0].Id,
            Weight = 3,
            CompletedAt = today.AddDays(-7),
            IsArchived = true,
            ArchivedAt = today.AddDays(-6),
        });

        await context.SaveChangesAsync();
    }
}