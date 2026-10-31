using ITUHomeBoard.Models.Enums;
using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Models.Interfaces;

using Microsoft.EntityFrameworkCore;

namespace ITUHomeBoard.Models;

public sealed class ItuHomeBoardDbContext(DbContextOptions<ItuHomeBoardDbContext> options) : DbContext(options)
{
    public DbSet<ShoppingList> ShoppingLists => Set<ShoppingList>();
    public DbSet<ShoppingItem> ShoppingItems => Set<ShoppingItem>();
    public DbSet<ShoppingCategory> ShoppingCategories => Set<ShoppingCategory>();

    public DbSet<UserEntity> Users => Set<UserEntity>();
    
    public DbSet<CalendarEvent> CalendarEvents => Set<CalendarEvent>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasPostgresEnum<UserGender>();
        modelBuilder.HasPostgresEnum<ShoppingUnit>();

        modelBuilder.Entity<UserEntity>(entity =>
        {
            entity.HasKey(e => e.Id);
        });

        modelBuilder.Entity<ShoppingItem>(entity =>
        {
            entity.HasOne<ShoppingList>()
                .WithMany()
                .HasForeignKey(item => item.ShoppingListId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne<ShoppingCategory>()
                .WithMany()
                .HasForeignKey(item => item.ShoppingCategoryId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<CalendarEvent>(entity =>
        {
            entity.HasOne<UserEntity>()
                .WithMany()
                .HasForeignKey(e => e.CreatedById)
                .OnDelete(DeleteBehavior.Cascade);
        });

        base.OnModelCreating(modelBuilder);
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var entriesToAddDate = ChangeTracker
            .Entries<IEntity>()
            .Where(e => e is { State: EntityState.Added });

        foreach (var entry in entriesToAddDate)
        {
            entry.Entity.CreatedAt = DateTime.UtcNow;
        }

        return base.SaveChangesAsync(cancellationToken);
    }
}