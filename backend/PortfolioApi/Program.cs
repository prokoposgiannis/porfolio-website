using Microsoft.EntityFrameworkCore;
using PortfolioApi.Data;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<PortfolioDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Portfolio")));

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
    options.AddDefaultPolicy(policy => policy.WithOrigins(allowedOrigins).AllowAnyHeader().WithMethods("GET")));

var app = builder.Build();

await SeedData.InitializeAsync(app.Services, app.Environment);

app.UseCors();
app.UseStaticFiles(); // serves wwwroot/images/*

// Absolute base URL for image links. Set PublicBaseUrl in production (behind a proxy);
// otherwise it falls back to the host the request came in on.
string BaseUrl(HttpRequest req) =>
    (app.Configuration["PublicBaseUrl"] ?? $"{req.Scheme}://{req.Host}").TrimEnd('/');

var api = app.MapGroup("/api/projects");

api.MapGet("/", async (PortfolioDbContext db, HttpRequest req) =>
{
    var projects = await db.Projects.AsNoTracking().OrderBy(p => p.SortOrder).ToListAsync();
    var baseUrl = BaseUrl(req);
    return projects.Select(p => ProjectDto.From(p, baseUrl));
});

api.MapGet("/{slug}", async (string slug, PortfolioDbContext db, HttpRequest req) =>
{
    var project = await db.Projects.AsNoTracking().FirstOrDefaultAsync(p => p.Slug == slug);
    return project is null
        ? Results.NotFound()
        : Results.Ok(ProjectDto.From(project, BaseUrl(req)));
});

app.Run();

// Field names match what the Next.js frontend already uses (former Firestore document shape).
record ProjectDto(
    int Id,
    int Index,
    string NextUrl,
    string Title,
    string Summary,
    List<string> FullDescription,
    string Tools,
    List<string> ImageUrls)
{
    public static ProjectDto From(Project p, string baseUrl) => new(
        p.Id,
        p.SortOrder,
        p.Slug,
        p.Title,
        p.Summary,
        p.FullDescription,
        p.Tools,
        p.ImageUrls.Select(u => u.StartsWith('/') ? baseUrl + u : u).ToList());
}
