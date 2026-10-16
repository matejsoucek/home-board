using ITUHomeBoard.Core.Mappings;
using Mapster;
using Microsoft.Extensions.DependencyInjection;

namespace ITUHomeBoard.Core.Configuration;

public static class CoreInstaller
{
    public static IServiceCollection InstallCoreServices(this IServiceCollection services)
    {
        services.AddMapster();
        MappingsConfig.Configure();
        TypeAdapterConfig.GlobalSettings.Compile();
        
        return services;
    }
}