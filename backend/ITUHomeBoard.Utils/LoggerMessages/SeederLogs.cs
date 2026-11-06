// Author: team

using Microsoft.Extensions.Logging;

namespace ITUHomeBoard.Utils.LoggerMessages;

public static partial class SeederLogs
{
    [LoggerMessage(Level = LogLevel.Information, Message = "Seeding database...")]
    public static partial void LogSeedingStarted(this ILogger logger);

    [LoggerMessage(Level = LogLevel.Information, Message = "Database Seeding completed!")]
    public static partial void LogSeedingCompleted(this ILogger logger);

    [LoggerMessage(LogLevel.Information, "Seeding users...")]
    public static partial void LogSeedingUsers(this ILogger logger);

    [LoggerMessage(LogLevel.Information, "Seeding shopping list...")]
    public static partial void LogSeedingShopping(this ILogger logger);

    [LoggerMessage(LogLevel.Information, "Seeding payments...")]
    public static partial void LogSeedingPayments(this ILogger logger);

    [LoggerMessage(LogLevel.Information, "Seeding kanban board...")]
    public static partial void LogSeedingKanban(this ILogger logger);
}