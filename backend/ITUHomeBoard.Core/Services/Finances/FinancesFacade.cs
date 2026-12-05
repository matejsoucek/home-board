// Author: Filip Vondrák (xvondr00)

using ITUHomeBoard.Core.Models.Requests.Finances;
using ITUHomeBoard.Core.Models.Responses.Finances;
using ITUHomeBoard.Models;
using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Mapster;

namespace ITUHomeBoard.Core.Services.Finances;

public sealed class FinancesFacade(
    IPaymentRepository paymentRepository,
    IPaymentShareRepository paymentShareRepository,
    IUserRepository userRepository,
    ItuHomeBoardDbContext dbContext)
{
    public async Task<List<PaymentResponse>> GetPayments(Guid requestUserId, CancellationToken cancellationToken = default)
    {
        var payments = await paymentRepository.GetAllPaymentsAsync(trackChanges: false, cancellationToken);

        using MapContextScope scope = new();
        scope.Context.Parameters["RequestUserId"] = requestUserId;
        return payments.Adapt<List<PaymentResponse>>();
    }

    public async Task<PaymentDetailResponse?> GetPaymentDetail(Guid id, Guid? requestUserId = null, CancellationToken cancellationToken = default)
    {
        var payment = await paymentRepository.GetPaymentDetailAsync(id, trackChanges: false, cancellationToken);
        if (payment is null) return null;

        using MapContextScope scope = new();
        if (requestUserId.HasValue)
        {
            scope.Context.Parameters["RequestUserId"] = requestUserId.Value;
        }
        return payment.Adapt<PaymentDetailResponse>();
    }

    public async Task<PaymentDetailResponse?> UpdatePayment(
        Guid id,
        UpdatePaymentRequest request,
        Guid? requestUserId = null,
        CancellationToken cancellationToken = default)
    {
        PaymentEntity? payment = await paymentRepository.GetPaymentDetailAsync(id, trackChanges: true, cancellationToken);
        if (payment is null) return null;

        var paidByUser = await userRepository.GetByIdAsync(request.PaidById, cancellationToken: cancellationToken);
        if (paidByUser is null) return null;

        var distinctUserIds = request.UserIds.Distinct().ToList();
        if (distinctUserIds.Count == 0) return null;

        if (!string.IsNullOrWhiteSpace(request.Name))
        {
            payment.Name = request.Name.Trim();
        }

        if (request.Category.HasValue)
        {
            payment.Category = request.Category.Value;
        }

        payment.PaidById = request.PaidById;
        payment.TotalAmount = request.TotalAmount;

        await paymentShareRepository.DeleteRangeAsync(payment.Shares.ToList(), cancellationToken);

        var shareAmount = Math.Round(request.TotalAmount / distinctUserIds.Count, 2);
        var now = DateTime.UtcNow;

        var newShares = distinctUserIds.Select(userId => new PaymentShareEntity
        {
            Id = Guid.NewGuid(),
            PaymentId = payment.Id,
            UserId = userId,
            Amount = shareAmount,
            CreatedAt = now,
        }).ToList();

        await paymentShareRepository.InsertSharesForPaymentAsync(payment.Id, newShares, cancellationToken);

        await dbContext.SaveChangesAsync(cancellationToken);

        return await GetPaymentDetail(payment.Id, requestUserId, cancellationToken);
    }

    public async Task<List<UserBalanceResponse>> GetUsersWithBalance(CancellationToken cancellationToken = default)
    {
        var users = await userRepository.GetUsersWithBalance(trackChanges: false, cancellationToken);
        return users.Adapt<List<UserBalanceResponse>>();
    }

    public async Task<UserBalanceDetailResponse?> GetUserDetailedBalance(Guid userId, CancellationToken cancellationToken = default)
    {
        var result = await userRepository.GetUserDetailedBalance(userId, trackChanges: false, cancellationToken);
        return result?.Adapt<UserBalanceDetailResponse>();
    }

    public async Task<PaymentDetailResponse?> CreatePayment(
        CreatePaymentRequest request,
        Guid? requestUserId = null,
        CancellationToken cancellationToken = default)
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
        await dbContext.SaveChangesAsync(cancellationToken);

        return await GetPaymentDetail(paymentId, requestUserId, cancellationToken);
    }
}