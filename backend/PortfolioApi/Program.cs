using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using PortfolioApi.Contact;
using PortfolioApi.Data;
using PortfolioApi.Words;
using Resend;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<PortfolioDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Portfolio")));

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
    options.AddDefaultPolicy(policy => policy.WithOrigins(allowedOrigins).AllowAnyHeader().WithMethods("GET", "POST")));

builder.Services.Configure<EmailOptions>(builder.Configuration.GetSection("Email"));
builder.Services.AddHttpClient<ResendClient>();
builder.Services.Configure<ResendClientOptions>(o => o.ApiToken = builder.Configuration["Resend:ApiToken"] ?? "");
builder.Services.AddTransient<IResend, ResendClient>();

builder.AddWords();

builder.Services.AddValidation();

// Behind a reverse proxy, enable forwarded headers so the client IP is the real one.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy(ContactEndpoints.RateLimitPolicy, http =>
        RateLimitPartition.GetFixedWindowLimiter(
            http.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(10) }));
    options.AddPolicy(WordsEndpoints.RateLimitPolicy, WordsEndpoints.RateLimit);
});

// The default also accepts "1" strings, which shows up as integer|string in the OpenAPI spec.
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.NumberHandling = JsonNumberHandling.Strict);
builder.Services.AddOpenApi();

var app = builder.Build();

await SeedData.InitializeAsync(app.Services, app.Environment);
await app.InitializeWordsAsync();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors();
app.UseRateLimiter();
app.UseStaticFiles();

// Behind a proxy the request host is not the public one, so production sets PublicBaseUrl.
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

app.MapWordsEndpoints();
app.MapContactEndpoints();

app.Run();

// Field names keep the shape of the former Firestore documents.
record ProjectDto(
    int Id,
    int Index,
    string NextUrl,
    string Title,
    string Summary,
    List<string> FullDescription,
    string Tools,
    List<string> ImageUrls,
    ProjectStatus Status)
{
    public static ProjectDto From(Project p, string baseUrl) => new(
        p.Id,
        p.SortOrder,
        p.Slug,
        p.Title,
        p.Summary,
        p.FullDescription,
        p.Tools,
        p.ImageUrls.Select(u => u.StartsWith('/') ? baseUrl + u : u).ToList(),
        p.Status);
}
