using Microsoft.EntityFrameworkCore;

namespace ITUHomeBoard.Models;

public sealed class ItuHomeBoardDbContext(DbContextOptions<ItuHomeBoardDbContext> options) : DbContext(options)
{

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
    }
}