// Author: Filip Vondrák (xvondr00)

namespace ITUHomeBoard.Utils;

public static class EnvReader
{
    public static string GetEnv(string key)
    {
        var value = Environment.GetEnvironmentVariable(key);

        return value
               ?? throw new InvalidOperationException($"Environment variable '{key}' not found.");
    }
}