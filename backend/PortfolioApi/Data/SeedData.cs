using System.Text.Json;

namespace PortfolioApi.Data;

public static class SeedData
{
    // Seeds only an empty database: after changing the seed or the model, delete Data/portfolio.db.
    public static async Task InitializeAsync(IServiceProvider services, IWebHostEnvironment env)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<PortfolioDbContext>();

        await db.Database.EnsureCreatedAsync();
        if (db.Projects.Any()) return;

        var path = Path.Combine(env.ContentRootPath, "Data", "projects.seed.json");
        await using var stream = File.OpenRead(path);
        var seed = await JsonSerializer.DeserializeAsync<List<SeedProject>>(stream, JsonSerializerOptions.Web) ?? [];

        db.Projects.AddRange(seed.Select(s => new Project
        {
            SortOrder = s.Index,
            Slug = s.NextUrl,
            Title = s.Title,
            Summary = s.Summary,
            FullDescription = s.FullDescription,
            Tools = s.Tools,
            ImageUrls = s.ImageUrls,
            Status = s.Status,
        }));
        await db.SaveChangesAsync();
    }

    private record SeedProject(
        int Index, string NextUrl, string Title, string Summary,
        List<string> FullDescription, string Tools, List<string> ImageUrls, ProjectStatus Status);
}
