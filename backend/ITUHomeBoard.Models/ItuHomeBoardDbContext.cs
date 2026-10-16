using ITUHomeBoard.Models.Enums;
using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Models.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace ITUHomeBoard.Models;

public sealed class ItuHomeBoardDbContext(DbContextOptions<ItuHomeBoardDbContext> options) : DbContext(options)
{
    public DbSet<UserEntity> Users => Set<UserEntity>();
    
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasPostgresEnum<UserGender>();

        modelBuilder.Entity<UserEntity>(entity =>
        {
            entity.HasKey(e => e.Id);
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