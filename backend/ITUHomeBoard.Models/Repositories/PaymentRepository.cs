// Author: Filip Vondrák (xvondr00)

using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Microsoft.EntityFrameworkCore;

namespace ITUHomeBoard.Models.Repositories;

public sealed class PaymentRepository(ItuHomeBoardDbContext dbContext)
    : Repository<PaymentEntity>(dbContext), IPaymentRepository
{
    public async Task<List<PaymentEntity>> GetAllPaymentsAsync(bool trackChanges = false, CancellationToken cancellationToken = default)
        => await (trackChanges ? DbSet : DbSet.AsNoTracking())
            .Include(paymentEntity => paymentEntity.Shares)
            .Include(paymentEntity => paymentEntity.PaidBy)
            .OrderByDescending(paymentEntity => paymentEntity.CreatedAt)
            .Where(paymentEntity => paymentEntity.RemovedAtDate == null)
            .ToListAsync(cancellationToken);

    public async Task<PaymentEntity?> GetPaymentDetailAsync(Guid id, bool trackChanges = false, CancellationToken cancellationToken = default)
        => await (trackChanges ? DbSet : DbSet.AsNoTracking())
            .Include(paymentEntity => paymentEntity.PaidBy)
            .Include(paymentEntity => paymentEntity.Shares)
                .ThenInclude(share => share.User)
            .Where(paymentEntity => paymentEntity.RemovedAtDate == null)
            .FirstOrDefaultAsync(paymentEntity => paymentEntity.Id == id, cancellationToken);
}