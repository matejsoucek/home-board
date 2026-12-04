// Author: xbondao00

namespace ITUHomeBoard.Models.Models;

public sealed class KanbanTaskAssignee
{
    public required Guid TaskId { get; set; }

    public KanbanTask? Task { get; set; }

    public required Guid UserId { get; set; }

    public UserEntity? User { get; set; }
}
