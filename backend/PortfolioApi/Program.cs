using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using PortfolioApi.Data;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<PortfolioDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Portfolio")));

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
    options.AddDefaultPolicy(policy => policy.WithOrigins(allowedOrigins).AllowAnyHeader().WithMethods("GET")));

// Numbers are plain JSON numbers (the default also accepts "1" strings, which shows up as integer|string in the spec).
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.NumberHandling = JsonNumberHandling.Strict);
builder.Services.AddOpenApi(); // spec at /openapi/v1.json, also written to backend/openapi on build

var app = builder.Build();

await SeedData.InitializeAsync(app.Services, app.Environment);

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors();
app.UseStaticFiles(); // serves wwwroot/images/*

// Absolute base URL for image links. Set PublicBaseUrl in production (behind a proxy);
// otherwise it falls back to the host the request came in on.
string BaseUrl(HttpRequest req) =>
    (app.Configuration["PublicBaseUrl"] ?? $"{req.Scheme}://{req.Host}").TrimEnd('/');

var api = app.MapGroup("/api/projects").WithTags("Projects");

api.MapGet("/", async Task<Ok<List<ProjectDto>>> (PortfolioDbContext db, HttpRequest req) =>
{
    var projects = await db.Projects.AsNoTracking().OrderBy(p => p.SortOrder).ToListAsync();
    var baseUrl = BaseUrl(req);
    return TypedResults.Ok(projects.Select(p => ProjectDto.From(p, baseUrl)).ToList());
})
.WithName("GetProjects")
.WithSummary("All projects, ordered by index.");

api.MapGet("/{slug}", async Task<Results<Ok<ProjectDto>, NotFound>> (string slug, PortfolioDbContext db, HttpRequest req) =>
{
    var project = await db.Projects.AsNoTracking().FirstOrDefaultAsync(p => p.Slug == slug);
    return project is null
        ? TypedResults.NotFound()
        : TypedResults.Ok(ProjectDto.From(project, BaseUrl(req)));
})
.WithName("GetProjectBySlug")
.WithSummary("One project by its URL slug (nextUrl).");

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
