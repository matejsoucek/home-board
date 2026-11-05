// Author: Filip Vondrák (xvondr00)

using ITUHomeBoard.Models.Models;

namespace ITUHomeBoard.Models.Repositories.Interfaces;

public interface IPaymentRepository : IRepository<PaymentEntity>
{
    public Task<List<PaymentEntity>> GetAllPaymentsAsync(
        bool trackChanges = false,
        CancellationToken cancellationToken = default);

    public Task<PaymentEntity?> GetPaymentDetailAsync(
        Guid id,
        bool trackChanges = false,
        CancellationToken cancellationToken = default);
}