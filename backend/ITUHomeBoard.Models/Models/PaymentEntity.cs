using ITUHomeBoard.Models.Enums;
using ITUHomeBoard.Models.Models.Interfaces;

namespace ITUHomeBoard.Models.Models;

public class PaymentEntity : IEntity
{
    public Guid Id { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? RemovedAtDate { get; set; }

    public required string Name { get; set; }

    public decimal TotalAmount { get; set; }

    public PaymentCategory Category { get; set; } = PaymentCategory.Other;

    public Guid PaidById { get; set; }

    public UserEntity? PaidBy { get; set; }

    public List<PaymentShareEntity> Shares { get; set; } = [];
}