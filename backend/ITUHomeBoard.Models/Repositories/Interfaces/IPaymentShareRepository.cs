// Author: Filip Vondrák (xvondr00)

using ITUHomeBoard.Models.Models;

namespace ITUHomeBoard.Models.Repositories.Interfaces;

public interface IPaymentShareRepository : IRepository<PaymentShareEntity>
{
    Task DeleteRangeAsync(
        IEnumerable<PaymentShareEntity> shares,
        CancellationToken cancellationToken = default);

    Task InsertSharesForPaymentAsync(
        Guid paymentId,
        IEnumerable<PaymentShareEntity> shares,
        CancellationToken cancellationToken = default);
}