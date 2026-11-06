using ITUHomeBoard.Models.Models.Interfaces;

namespace ITUHomeBoard.Models.Models;

public class PaymentShareEntity : IEntity
{
    public Guid Id { get; set; }

    public Guid PaymentId { get; set; }

    public PaymentEntity? Payment { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? RemovedAtDate { get; set; }

    public Guid UserId { get; set; }

    public UserEntity? User { get; set; }

    public decimal Amount { get; set; }
}