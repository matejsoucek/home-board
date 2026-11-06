// Author: Filip Vondrák (xvondr00)

using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

namespace ITUHomeBoard.Models.Repositories;

public sealed class PaymentShareRepository(ItuHomeBoardDbContext dbContext)
    : Repository<PaymentShareEntity>(dbContext), IPaymentShareRepository
{
    public Task DeleteRangeAsync(
        IEnumerable<PaymentShareEntity> shares,
        CancellationToken cancellationToken = default)
    {
        DbSet.RemoveRange(shares);
        return Task.CompletedTask;
    }

    public async Task InsertSharesForPaymentAsync(
        Guid paymentId,
        IEnumerable<PaymentShareEntity> shares,
        CancellationToken cancellationToken = default)
    {
        var sharesList = shares.ToList();
        foreach (var share in sharesList)
        {
            share.PaymentId = paymentId;
        }

        await DbSet.AddRangeAsync(sharesList, cancellationToken);
    }
}