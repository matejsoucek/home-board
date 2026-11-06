// Author: Filip Vondrák (xvondr00)

using ITUHomeBoard.Models.Models;
using ITUHomeBoard.Models.Repositories.Interfaces;

using Microsoft.EntityFrameworkCore;

namespace ITUHomeBoard.Models.Repositories;

public sealed class UserRepository(ItuHomeBoardDbContext dbContext)
    : Repository<UserEntity>(dbContext), IUserRepository
{
    public Task<UserEntity?> GetByUsernameAsync(string username, bool trackChanges = false,
        CancellationToken cancellationToken = default)
    {
        var query = trackChanges ? DbSet : DbSet.AsNoTracking();

        return query.FirstOrDefaultAsync(user => user.Username == username, cancellationToken);
    }

    public async Task<List<(UserEntity User, decimal Balance, List<(UserEntity OtherUser, decimal Amount)> Debts)>>
        GetUsersWithBalance(
            bool trackChanges = false,
            CancellationToken cancellationToken = default)
    {
        var query = trackChanges ? DbSet : DbSet.AsNoTracking();

        // Fetch total balances for all active users in a single SQL query
        var usersWithBalance = await query
            .Where(user => user.RemovedAtDate == null)
            .Select(user => new
            {
                User = user,
                Balance =
                    (DbContext.PaymentShares
                        .Where(share => share.RemovedAtDate == null
                                        && share.UserId != user.Id
                                        && share.User != null && share.User.RemovedAtDate == null
                                        && share.Payment != null
                                        && share.Payment.PaidById == user.Id
                                        && share.Payment.RemovedAtDate == null)
                        .Sum(share => (decimal?)share.Amount) ?? 0m)
                    -
                    (DbContext.PaymentShares
                        .Where(share => share.RemovedAtDate == null
                                        && share.UserId == user.Id
                                        && share.Payment != null
                                        && share.Payment.PaidById != user.Id
                                        && share.Payment.PaidBy != null && share.Payment.PaidBy.RemovedAtDate == null
                                        && share.Payment.RemovedAtDate == null)
                        .Sum(share => (decimal?)share.Amount) ?? 0m)
            })
            .ToListAsync(cancellationToken);

        // Prepare a dictionary to store simplified debts for EVERY user
        var debtsByUser = usersWithBalance.ToDictionary(
            x => x.User.Id,
            _ => new List<(UserEntity OtherUser, decimal Amount)>());

        // Separate into debtors and creditors
        var debtors = usersWithBalance
            .Where(x => x.Balance < 0m)
            .Select(x => (x.User, Amount: -x.Balance))
            .OrderByDescending(x => x.Amount)
            .ToList();

        var creditors = usersWithBalance
            .Where(x => x.Balance > 0m)
            .Select(x => (x.User, Amount: x.Balance))
            .OrderByDescending(x => x.Amount)
            .ToList();

        int d = 0, c = 0;

        // Run the greedy algorithm once to populate debts for everyone
        while (d < debtors.Count && c < creditors.Count)
        {
            var debtor = debtors[d];
            var creditor = creditors[c];

            decimal settledAmount = Math.Min(debtor.Amount, creditor.Amount);

            // Add positive record for creditor (debtor owes them)
            debtsByUser[creditor.User.Id].Add((debtor.User, settledAmount));

            // Add negative record for debtor (they owe the creditor)
            debtsByUser[debtor.User.Id].Add((creditor.User, -settledAmount));

            debtors[d] = (debtor.User, debtor.Amount - settledAmount);
            creditors[c] = (creditor.User, creditor.Amount - settledAmount);

            if (debtors[d].Amount == 0m) d++;
            if (creditors[c].Amount == 0m) c++;
        }

        // Return complete data for all users
        return usersWithBalance
            .Select(x => (x.User, x.Balance, debtsByUser[x.User.Id]))
            .ToList();
    }

    public async Task<(UserEntity User, decimal Balance, List<(UserEntity OtherUser, decimal Amount)> Debts)?>
        GetUserDetailedBalance(
            Guid userId,
            bool trackChanges = false,
            CancellationToken cancellationToken = default)
    {
        var allUsers = await GetUsersWithBalance(trackChanges, cancellationToken);
        var match = allUsers.FirstOrDefault(x => x.User.Id == userId);

        return match.User is null ? null : match;
    }
}