// Author: Filip Vondrák (xvondr00)

using System.ComponentModel.DataAnnotations.Schema;

using ITUHomeBoard.Models.Enums;
using ITUHomeBoard.Models.Models.Interfaces;

namespace ITUHomeBoard.Models.Models;

public class UserEntity : IEntity
{
    public Guid Id { get; set; }

    public required string DisplayName { get; set; }

    public required string Username { get; set; }

    public required string Name { get; set; }

    public required string Surname { get; set; }

    public required string Email { get; set; }

    public string? ProfilePictureUrl { get; set; }

    public UserGender Gender { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? RemovedAtDate { get; set; }

    public List<PaymentShareEntity> PaymentShares { get; set; } = [];

    public ICollection<CalendarEvent> CalendarEvents { get; set; } = new List<CalendarEvent>();
}