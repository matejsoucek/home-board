// Author: team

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
    public DbSet<PaymentEntity> Payments => Set<PaymentEntity>();
    public DbSet<PaymentShareEntity> PaymentShares => Set<PaymentShareEntity>();

    public DbSet<KanbanColumn> KanbanColumns => Set<KanbanColumn>();
    public DbSet<KanbanTask> KanbanTasks => Set<KanbanTask>();
    public DbSet<KanbanTaskAssignee> KanbanTaskAssignees => Set<KanbanTaskAssignee>();

    public DbSet<CalendarEvent> CalendarEvents => Set<CalendarEvent>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasPostgresEnum<UserGender>();
        modelBuilder.HasPostgresEnum<ShoppingUnit>();
        modelBuilder.HasPostgresEnum<PaymentCategory>();

        modelBuilder.Entity<UserEntity>(entity =>
        {
            entity.HasKey(e => e.Id);
        });

        modelBuilder.Entity<PaymentEntity>(entity =>
        {
            entity.HasKey(e => e.Id);

            entity.HasOne(e => e.PaidBy)
                .WithMany()
                .HasForeignKey(e => e.PaidById)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<PaymentShareEntity>(entity =>
        {
            entity.HasKey(e => e.Id);

            entity.HasOne(e => e.Payment)
                .WithMany(p => p.Shares)
                .HasForeignKey(e => e.PaymentId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.User)
                .WithMany(u => u.PaymentShares)
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.Restrict);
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

        modelBuilder.Entity<KanbanTask>(entity =>
        {
            entity.HasOne(task => task.Column)
                .WithMany(column => column.Tasks)
                .HasForeignKey(task => task.ColumnId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(task => task.CreatedBy)
                .WithMany()
                .HasForeignKey(task => task.CreatedById)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<KanbanTaskAssignee>(entity =>
        {
            entity.HasIndex(assignee => new { assignee.TaskId, assignee.UserId })
                .IsUnique();

            entity.HasOne(assignee => assignee.Task)
                .WithMany(task => task.Assignees)
                .HasForeignKey(assignee => assignee.TaskId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(assignee => assignee.User)
                .WithMany()
                .HasForeignKey(assignee => assignee.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<CalendarEvent>(entity =>
        {
            entity.HasOne(e => e.CreatedBy)
                .WithMany(u => u.CalendarEvents)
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
            if (entry.Entity.CreatedAt != default) break;
            entry.Entity.CreatedAt = DateTime.UtcNow;
        }

        return base.SaveChangesAsync(cancellationToken);
    }
}