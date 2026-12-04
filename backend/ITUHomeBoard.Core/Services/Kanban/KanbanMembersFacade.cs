// Author: xbondao00

using ITUHomeBoard.Core.Models.Responses.Kanban;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Mapster;

namespace ITUHomeBoard.Core.Services.Kanban;

public sealed class KanbanMembersFacade(IUserRepository userRepository)
{
    public async Task<List<KanbanUserResponse>> GetMembers(CancellationToken cancellationToken = default)
    {
        var users = await userRepository.GetAllAsync(cancellationToken: cancellationToken);

        return users
            .Where(user => user.RemovedAtDate == null)
            .OrderBy(user => user.DisplayName)
            .Adapt<List<KanbanUserResponse>>();
    }
}