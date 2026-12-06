// Author: Filip Vondrák (xvondr00), Matěj Souček (xsoucem00)

using ITUHomeBoard.Core.Models.Requests.Finances;
using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

namespace ITUHomeBoard.Core.Services.Finances;

public sealed class PaymentService(
    IPaymentRepository paymentRepository,
    IPaymentShareRepository paymentShareRepository,
    IUserRepository userRepository)
{
    public async Task<Guid?> AddPayment(CreatePaymentRequest request, CancellationToken cancellationToken = default)
    {
        var paidByUser = await userRepository.GetByIdAsync(request.PaidById, cancellationToken: cancellationToken);
        if (paidByUser is null) return null;

        var distinctUserIds = request.UserIds.Distinct().ToList();
        if (distinctUserIds.Count == 0) return null;

        var paymentId = Guid.NewGuid();
        var now = DateTime.UtcNow;

        PaymentEntity payment = new()
        {
            Id = paymentId,
            Name = request.Name.Trim(),
            Category = request.Category,
            TotalAmount = request.TotalAmount,
            PaidById = request.PaidById,
            CreatedAt = now,
        };

        var shareAmount = Math.Round(request.TotalAmount / distinctUserIds.Count, 2);

        foreach (var userId in distinctUserIds)
        {
            await paymentShareRepository.InsertAsync(new PaymentShareEntity
            {
                Id = Guid.NewGuid(),
                PaymentId = paymentId,
                UserId = userId,
                Amount = shareAmount,
                CreatedAt = now,
            }, cancellationToken);
        }

        await paymentRepository.InsertAsync(payment, cancellationToken);

        return paymentId;
    }
}
