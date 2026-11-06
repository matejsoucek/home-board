// Author: xbondao00

using System.ComponentModel.DataAnnotations;

namespace ITUHomeBoard.Core.Models.Requests.Kanban;

public sealed record SetKanbanAutoArchiveRequest
{
    [Range(1, 525600)]
    public int? Minutes { get; init; }
}