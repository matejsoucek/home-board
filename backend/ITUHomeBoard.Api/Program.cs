using ITUHomeBoard.Core.Configuration;
using ITUHomeBoard.Models;
using ITUHomeBoard.Models.Configuration;
using ITUHomeBoard.Utils.LoggerMessages;

#if !DEBUG
var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    ContentRootPath = AppContext.BaseDirectory
});
#else
var builder = WebApplication.CreateBuilder(args);
#endif

// Add services to the container.
builder.Services.InstallCoreServices();
builder.Services.InstallModelsServices();

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

builder.Services.AddCors(options =>
{
#if DEBUG
    options.AddPolicy("Frontend", policy =>
    {
        policy
            .AllowAnyOrigin()
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
#endif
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

#if !DEBUG
app.UseDefaultFiles();
app.UseStaticFiles();
#endif

app.UseAuthorization();

app.MapControllers();

#if !DEBUG
app.MapFallbackToFile("index.html");
#endif

app.Run();