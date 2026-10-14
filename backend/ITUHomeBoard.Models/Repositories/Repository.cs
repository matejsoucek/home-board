using ITUHomeBoard.Models.Exceptions;
using ITUHomeBoard.Models.Models.Interfaces;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Microsoft.EntityFrameworkCore;

namespace ITUHomeBoard.Models.Repositories;

public abstract class Repository<TEntity>(ItuHomeBoardDbContext dbContext) :
    IRepository<TEntity> where TEntity : class, IEntity
{
    protected ItuHomeBoardDbContext DbContext { get; } = dbContext;
    protected DbSet<TEntity> DbSet { get; } = dbContext.Set<TEntity>();

    public async Task<List<TEntity>> GetAllAsync(
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
    {
        IQueryable<TEntity> query =
            trackChanges ? DbSet : DbSet.AsNoTracking();

        return await query.ToListAsync(cancellationToken);
    }

    public async Task InsertAsync(
        TEntity entity,
        CancellationToken cancellationToken = default)
    {
        await DbSet.AddAsync(entity, cancellationToken);
    }

    public Task UpdateAsync(
        TEntity entity,
        CancellationToken cancellationToken = default)
    {
        DbSet.Update(entity);
        return Task.CompletedTask;
    }

    public async Task DeleteAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        TEntity entity = await GetByIdAsync(id, true, cancellationToken);
        DbSet.Remove(entity);
    }

    public async Task<TEntity> GetByIdAsync(
        Guid id,
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
    {
        IQueryable<TEntity> query =
            trackChanges ? DbSet : DbSet.AsNoTracking();

        return await query.FirstOrDefaultAsync(entity => entity.Id == id, cancellationToken)
               ?? throw new EntityNotFoundException(typeof(TEntity).Name, id);
    }
}