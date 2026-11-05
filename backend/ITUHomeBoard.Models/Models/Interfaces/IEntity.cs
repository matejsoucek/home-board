// Author: Filip Vondrák (xvondr00)

using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ITUHomeBoard.Models.Models.Interfaces;

public interface IEntity
{
    [Key] public Guid Id { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? RemovedAtDate { get; set; }

    [NotMapped] public bool IsDeactivated => RemovedAtDate.HasValue;
}