using ITUHomeBoard.Core.Configuration;
using ITUHomeBoard.Models;
using ITUHomeBoard.Models.Configuration;
using ITUHomeBoard.Utils.LoggerMessages;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.InstallCoreServices();
builder.Services.InstallModelsServices();

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy
            .WithOrigins("http://localhost:4200")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

builder.Logging.ClearProviders();
builder.Logging.AddConsole();

#if DEBUG
builder.Services.AddScoped<DatabaseSeeder>();
#endif

var app = builder.Build();

#if DEBUG
if (args.Contains("--seed"))
{
    await using var scope = app.Services.CreateAsyncScope();
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
    var seeder = scope.ServiceProvider.GetRequiredService<DatabaseSeeder>();
    
    logger.LogSeedingStarted();
    
    await seeder.SeedAsync();
    
    logger.LogSeedingCompleted();
    return;
}
#endif

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("Frontend");

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();