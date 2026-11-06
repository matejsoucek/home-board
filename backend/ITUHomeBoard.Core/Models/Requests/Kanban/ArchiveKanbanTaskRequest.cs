// Author: xbondao00

using System.ComponentModel.DataAnnotations;

namespace ITUHomeBoard.Core.Models.Requests.Kanban;

public sealed record ArchiveKanbanTaskRequest
{
    [Required] public required bool IsArchived { get; init; }
}